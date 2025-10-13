import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload as UploadIcon, X, Image as ImageIcon, ArrowRight } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type ApiCard = {
  id: number;
  title: string;
  subtitle?: string;
  image: string;
  order?: number;
  is_active?: boolean;
  cta_text?: string;
  cta_url?: string;
};

type ApiCategory = {
  id: number;
  title: string;
  slug?: string;
  description?: string;
  order?: number;
  is_active?: boolean;
  background_color?: string;
  accent_color?: string;
  cards?: ApiCard[];
};

const API_BASE = import.meta.env.VITE_API_BASE || "https://admin.clickbook.world";

const Upload = () => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);

  const [categories, setCategories] = useState<ApiCategory[] | null>(null);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [catError, setCatError] = useState<string | null>(null);

  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    let mounted = true;
    setLoadingCategories(true);
    setCatError(null);

    fetch(`${API_BASE}/api/categories/`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
        return res.json();
      })
      .then((json: ApiCategory[]) => {
        if (!mounted) return;
        const list = (json || [])
          .filter((c) => c.is_active !== false)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
        setCategories(list);
      })
      .catch((err: any) => {
        if (!mounted) return;
        console.error("Categories fetch error:", err);
        setCatError(err?.message || "Failed to load categories");
        setCategories([]);
      })
      .finally(() => {
        if (!mounted) return;
        setLoadingCategories(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const categoryOptions = useMemo(() => {
    return (categories || []).map((c) => {
      const value = c.slug ?? String(c.id);
      const thumb =
        (c.cards ?? [])
          .filter((card) => card?.is_active !== false && !!card?.image)
          .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0]?.image || null;
      return {
        value,
        label: c.title,
        description: c.description ?? "",
        thumb,
        raw: c,
      };
    });
  }, [categories]);

  const findCategoryByValue = (val: string | null) =>
    categoryOptions.find((o) => !!val && o.value === val);

  const selectedCategoryMeta = useMemo(() => {
    if (!selectedCategory) return null;
    return findCategoryByValue(selectedCategory) ?? null;
  }, [selectedCategory, categoryOptions]);

  useEffect(() => {
    if (loadingCategories || !categories) return;
    const categoryFromUrl = searchParams.get("category");
    if (!categoryFromUrl) return;
    const opt = findCategoryByValue(categoryFromUrl);
    if (opt) setSelectedCategory(opt.value);
  }, [loadingCategories, categories, searchParams]);

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));

    if (imageFiles.length !== files.length) {
      toast({
        title: "Invalid files detected",
        description: "Only image files are allowed.",
        variant: "destructive",
      });
    }

    setSelectedFiles((prev) => [...prev, ...imageFiles]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleProceedToEditor = async () => {
    if (selectedFiles.length === 0) {
      toast({
        title: "No images selected",
        description: "Please select at least one image to continue.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedCategory) {
      toast({
        title: "Category required",
        description: "Please select a category for your album.",
        variant: "destructive",
      });
      return;
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      sessionStorage.setItem(
        "pendingUpload",
        JSON.stringify({
          selectedCategory,
          fileCount: selectedFiles.length,
        })
      );

      toast({
        title: "Please sign in",
        description: "You need to sign in to create your album.",
      });

      navigate("/auth");
      return;
    }

    setIsUploading(true);

    try {
      const friendlyName =
        selectedCategoryMeta?.label ||
        selectedCategory.replace(/[-_]/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

      const { data: album, error: albumError } = await supabase
        .from("photo_albums")
        .insert({
          title: `New ${friendlyName} Album`,
          user_id: session.user.id,
          collection_type: selectedCategory,
        })
        .select()
        .single();

      if (albumError) throw albumError;

      const uploadPromises = selectedFiles.map(async (file, index) => {
        const fileExt = file.name.split(".").pop();
        const fileName = `${album.id}/${Date.now()}-${index}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from("album-photos")
          .upload(fileName, file);

        if (uploadError) throw uploadError;

        const {
          data: { publicUrl },
        } = supabase.storage.from("album-photos").getPublicUrl(fileName);

        return supabase.from("album_photos").insert({
          album_id: album.id,
          image_url: publicUrl,
          sort_order: index,
        });
      });

      await Promise.all(uploadPromises);

      toast({
        title: "Upload successful!",
        description: "Your images have been uploaded. Redirecting to editor...",
      });

      navigate(`/editor/${album.id}`);
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: "There was an error uploading your images. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-primary/5 to-accent/10 py-8">
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Create Your
            <span className="block bg-gradient-to-r from-primary via-accent to-primary-glow bg-clip-text text-transparent">
              Memory Album
            </span>
          </h1>
          <p className="text-xl text-muted-foreground">
            Upload your photos and let us create a beautiful album in just 60 seconds
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Category Selection (compact) */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ImageIcon className="h-4 w-4" />
                Choose Category
              </CardTitle>
              <CardDescription className="text-sm">
                Select the type of album you want
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="category" className="text-xs">Album Category *</Label>

                {loadingCategories ? (
                  <div className="mt-2 h-8 rounded-md bg-muted animate-pulse" />
                ) : catError ? (
                  <div className="mt-2 text-xs text-destructive">{catError}</div>
                ) : (
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="mt-1 h-9 text-sm px-3 py-1">
                      <SelectValue placeholder="Choose a category..." />
                    </SelectTrigger>
                    <SelectContent className="text-sm">
                      {categoryOptions.map((option) => (
                        <SelectItem
                          key={option.value}
                          value={option.value}
                          className="py-1.5"
                        >
                          <div className="flex items-center gap-2">
                            {option.thumb ? (
                              <img
                                src={option.thumb}
                                alt={option.label}
                                className="h-5 w-5 rounded object-cover"
                              />
                            ) : (
                              <ImageIcon className="h-4 w-4 text-muted-foreground" />
                            )}
                            <div className="flex flex-col leading-tight">
                              <span className="font-medium text-sm">{option.label}</span>
                              {option.description ? (
                                <span className="text-[11px] text-muted-foreground line-clamp-1">
                                  {option.description}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Big Category Preview */}
              {selectedCategoryMeta && (
                <div className="rounded-xl overflow-hidden border bg-muted/30">
                  {selectedCategoryMeta.thumb ? (
                    <div className="relative w-full h-56 md:h-64">
                      <img
                        src={selectedCategoryMeta.thumb}
                        alt={selectedCategoryMeta.label}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-background/10 to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 p-4">
                        <h3 className="text-lg font-semibold">{selectedCategoryMeta.label} Album</h3>
                        {selectedCategoryMeta.description ? (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {selectedCategoryMeta.description}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 flex items-center gap-3">
                      <div className="p-3 bg-primary/10 rounded-lg">
                        <ImageIcon className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-medium">{selectedCategoryMeta.label} Album</h3>
                        {selectedCategoryMeta.description ? (
                          <p className="text-sm text-muted-foreground">{selectedCategoryMeta.description}</p>
                        ) : null}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* File Upload */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UploadIcon className="h-5 w-5" />
                Upload Photos
              </CardTitle>
              <CardDescription>Select multiple images to create your album</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center hover:border-primary/50 transition-colors">
                <UploadIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg font-medium mb-2">Drag & drop your images here</p>
                <p className="text-muted-foreground mb-4">or click to browse files</p>
                <Input type="file" multiple accept="image/*" onChange={handleFileSelect} className="hidden" id="file-upload" />
                <Button asChild variant="outline" size="sm">
                  <label htmlFor="file-upload" className="cursor-pointer">
                    Choose Files
                  </label>
                </Button>
              </div>

              {selectedFiles.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-medium mb-3">Selected Images ({selectedFiles.length})</h3>
                  <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={URL.createObjectURL(file)}
                          alt={`Preview ${index + 1}`}
                          className="w-full h-16 object-cover rounded-lg"
                        />
                        <button
                          onClick={() => removeFile(index)}
                          className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Proceed Button */}
        <div className="text-center mt-8">
          <Button
            onClick={handleProceedToEditor}
            disabled={isUploading || selectedFiles.length === 0 || !selectedCategory}
            size="lg"
            className="min-w-[250px]"
          >
            {isUploading ? (
              "Creating Album..."
            ) : (
              <>
                Make your ClickBook
                <ArrowRight className="ml-2 h-5 w-5" />
              </>
            )}
          </Button>
          <p className="text-sm text-muted-foreground mt-2">
            {selectedFiles.length === 0
              ? "Select images and category to continue"
              : !selectedCategory
              ? "Please select a category"
              : `${selectedFiles.length} image${selectedFiles.length === 1 ? "" : "s"} selected`}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Upload;
