import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Upload as UploadIcon,
  X,
  Image as ImageIcon,
  ArrowRight,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api"; // ✅ your axios instance configured for Django backend
import { compressImage } from "@/utils/imageCompression";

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

const API_BASE = import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000";

// 🔥 5MB file limit
const MAX_FILE_SIZE = 10 * 1024 * 1024;

// 🔁 Upload with retry (max 3 retries per file)
async function uploadWithRetry(
  apiCall: () => Promise<any>,
  index: number,
  retries = 0
): Promise<any> {
  try {
    return await apiCall();
  } catch (err) {
    if (retries < 2) {

      return uploadWithRetry(apiCall, index, retries + 1);
    }
    throw err;
  }
}



const Upload = () => {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [categories, setCategories] = useState<ApiCategory[] | null>(null);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [catError, setCatError] = useState<string | null>(null);
  const [progressMap, setProgressMap] = useState<{ [key: number]: number }>({});
  const [isDragging, setIsDragging] = useState(false);


  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();

  const isLoggedIn = () => {
    return !!localStorage.getItem("user");
  };




  // ✅ Fetch categories from Django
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

  // ✅ Auto-select category from URL
  useEffect(() => {
    if (loadingCategories || !categories) return;
    const categoryFromUrl = searchParams.get("category");
    if (!categoryFromUrl) return;
    const opt = findCategoryByValue(categoryFromUrl);
    if (opt) setSelectedCategory(opt.value);
  }, [loadingCategories, categories, searchParams]);

  const handleDroppedFiles = async (files: File[]) => {
    const validImages = files.filter((file) => {
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Invalid file",
          description: `${file.name} is not an image.`,
          variant: "destructive",
        });
        return false;
      }

      if (file.size > MAX_FILE_SIZE) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds 10MB limit.`,
          variant: "destructive",
        });
        return false;
      }

      return true;
    });

    // 🔥 NEW: compress images BEFORE saving to state
    const compressedImages = await Promise.all(
      validImages.map((file) => compressImage(file))
    );

    setSelectedFiles((prev) => [...prev, ...compressedImages]);
  };


  const handleFileSelect = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(event.target.files || []);

    const validImages = files.filter((file) => {
      if (!file.type.startsWith("image/")) {
        toast({
          title: "Invalid file",
          description: `${file.name} is not an image.`,
          variant: "destructive",
        });
        return false;
      }

      if (file.size > MAX_FILE_SIZE) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds 10MB limit.`,
          variant: "destructive",
        });
        return false;
      }

      return true;
    });

    // 🔥 NEW: compress before adding to state
    const compressedImages = await Promise.all(
      validImages.map((file) => compressImage(file))
    );

    setSelectedFiles((prev) => [...prev, ...compressedImages]);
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

    const user = localStorage.getItem("user");

    if (!user) {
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

    const parsedUser = JSON.parse(user);
    setIsUploading(true);
    setProgressMap({}); // reset per-image progress

    try {
      const friendlyName =
        selectedCategoryMeta?.label ||
        selectedCategory
          .replace(/[-_]/g, " ")
          .replace(/\b\w/g, (m) => m.toUpperCase());

      // ✅ Create the album first
      const albumRes = await api.post("/api/albums/", {
        title: `New ${friendlyName} Album`,
        category: selectedCategory,
        email: parsedUser.email,
        phone_number: parsedUser.phoneNumber,
        album_date: new Date().toISOString().split("T")[0],
      });

      const album = albumRes.data;

      // ✅ Batch upload function with per-image progress
      async function uploadSequentially(files: File[]) {
        for (let i = 0; i < files.length; i++) {
          const file = files[i];

          const formData = new FormData();
          formData.append("image", file);
          formData.append("album_id", album.id.toString());
          formData.append("order", i.toString()); // ✅ SAFE ORDER

          await uploadWithRetry(
            () =>
              api.post("/api/upload-photo/", formData, {
                onUploadProgress: (event) => {
                  if (!event.total) return;

                  const percent = (event.loaded / event.total) * 100;

                  // per-image progress
                  setProgressMap((prev) => ({
                    ...prev,
                    [i]: percent,
                  }));

                  // total progress (simple + correct)
                  const completed = i;
                  const total =
                    ((completed + percent / 100) / files.length) * 100;

                  setUploadProgress(total);
                },
              }),
            i
          );
        }
      }


      await uploadSequentially(selectedFiles);


      toast({
        title: "Upload successful!",
        description: "Your images have been uploaded. Redirecting to editor...",
      });

      navigate(`/editor/${album.id}`);
    } catch (error: any) {

      toast({
        title: "Upload failed",
        description:
          error.response?.data?.error ||
          "There was an error uploading your images. Please try again.",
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

        {/* Category & Upload Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Category Selection */}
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
              <Label htmlFor="category" className="text-xs">
                Album Category *
              </Label>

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
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
              <CardDescription>Select images for your album</CardDescription>
            </CardHeader>
            <CardContent>
              <div
                onClick={() => {
                  if (!isLoggedIn()) {
                    toast({
                      title: "Please sign in",
                      description: "Log in to upload photos.",
                    });
                    navigate("/auth");
                  }
                }}
                onDragOver={(e) => {
                  e.preventDefault(); // 🔥 REQUIRED
                  setIsDragging(true);
                }}
                onDragLeave={() => {
                  setIsDragging(false);
                }}
                onDrop={(e) => {
                  e.preventDefault(); // 🔥 REQUIRED
                  setIsDragging(false);

                  if (!isLoggedIn()) {
                    toast({
                      title: "Please sign in",
                      description: "Log in to upload photos.",
                    });
                    navigate("/auth");
                    return;
                  }

                  const files = Array.from(e.dataTransfer.files || []);
                  handleDroppedFiles(files);
                }}
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer
    ${isDragging
                    ? "border-primary bg-primary/5"
                    : "border-muted-foreground/25 hover:border-primary/50"
                  }`}
              >
                <UploadIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />

                <p className="text-lg font-medium mb-2">
                  {isDragging ? "Release to upload" : "Drag & drop your images here"}
                </p>

                <p className="text-muted-foreground mb-4">or click to browse files</p>

                <Input
                  type="file"
                  multiple
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="file-upload"
                />

                <Button
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation(); // 🔥 prevents double-trigger
                    if (!isLoggedIn()) {
                      localStorage.setItem("redirect_after_login", "/upload");
                      localStorage.setItem(
                        "redirect_after_login",
                        `/upload?category=${selectedCategory || ""}`
                      );

                      toast({
                        title: "Please sign in",
                        description: "You must log in before uploading photos.",
                      });

                      navigate("/auth");
                      return;
                    }

                    document.getElementById("file-upload")?.click();
                  }}
                >
                  Choose Files
                </Button>
              </div>


              <p className="text-xs text-muted-foreground mt-2">
                Max file size: <span className="font-semibold">10MB per image</span>
              </p>

              {selectedFiles.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-medium mb-3">
                    Selected Images ({selectedFiles.length})
                  </h3>
                  <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                    {selectedFiles.map((file, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={URL.createObjectURL(file)}
                          loading="lazy"
                          crossOrigin="anonymous"
                          alt={`Preview ${index + 1}`}
                          className="w-full h-16 object-cover rounded-lg"
                        />
                        <button
                          onClick={() => removeFile(index)}
                          className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </button>

                        {/* 🧩 Per-image upload bar */}
                        {isUploading && (
                          <div className="absolute bottom-0 left-0 w-full h-1 bg-black/20 rounded-b-lg overflow-hidden">
                            <div
                              className="bg-primary h-full transition-all"
                              style={{ width: `${progressMap[index] || 0}%` }}
                            />
                          </div>
                        )}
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
            {isUploading ? "Creating Album..." : "Make your ClickBook"}
            <ArrowRight className="ml-2 h-5 w-5" />
          </Button>

          {isUploading && (
            <div className="w-full max-w-md mx-auto mt-4">
              <div className="w-full bg-muted h-3 rounded-full overflow-hidden">
                <div
                  className="bg-primary h-full transition-[width] duration-200 ease-in-out"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Uploading… {Math.round(uploadProgress)}%
              </p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default Upload;
