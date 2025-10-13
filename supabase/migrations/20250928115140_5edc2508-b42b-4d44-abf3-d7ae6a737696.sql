-- Create user profiles table
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policies for profiles
CREATE POLICY "Users can view their own profile" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create photo albums table
CREATE TABLE public.photo_albums (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  collection_type TEXT NOT NULL DEFAULT 'travel',
  cover_image_url TEXT,
  is_published BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for albums
ALTER TABLE public.photo_albums ENABLE ROW LEVEL SECURITY;

-- Create policies for albums
CREATE POLICY "Users can view their own albums" 
ON public.photo_albums 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can view published albums" 
ON public.photo_albums 
FOR SELECT 
USING (is_published = true);

CREATE POLICY "Users can create their own albums" 
ON public.photo_albums 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own albums" 
ON public.photo_albums 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own albums" 
ON public.photo_albums 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create album photos table
CREATE TABLE public.album_photos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  album_id UUID NOT NULL REFERENCES public.photo_albums(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  caption TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS for album photos
ALTER TABLE public.album_photos ENABLE ROW LEVEL SECURITY;

-- Create policies for album photos
CREATE POLICY "Users can view photos of their albums" 
ON public.album_photos 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.photo_albums 
    WHERE photo_albums.id = album_photos.album_id 
    AND photo_albums.user_id = auth.uid()
  )
);

CREATE POLICY "Users can view photos of published albums" 
ON public.album_photos 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.photo_albums 
    WHERE photo_albums.id = album_photos.album_id 
    AND photo_albums.is_published = true
  )
);

CREATE POLICY "Users can create photos in their albums" 
ON public.album_photos 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.photo_albums 
    WHERE photo_albums.id = album_photos.album_id 
    AND photo_albums.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update photos in their albums" 
ON public.album_photos 
FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM public.photo_albums 
    WHERE photo_albums.id = album_photos.album_id 
    AND photo_albums.user_id = auth.uid()
  )
);

CREATE POLICY "Users can delete photos in their albums" 
ON public.album_photos 
FOR DELETE 
USING (
  EXISTS (
    SELECT 1 FROM public.photo_albums 
    WHERE photo_albums.id = album_photos.album_id 
    AND photo_albums.user_id = auth.uid()
  )
);

-- Create storage bucket for album photos
INSERT INTO storage.buckets (id, name, public) VALUES ('album-photos', 'album-photos', true);

-- Create policies for storage
CREATE POLICY "Allow authenticated users to upload photos" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'album-photos' AND auth.role() = 'authenticated');

CREATE POLICY "Allow public read access to album photos" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'album-photos');

CREATE POLICY "Allow users to update their own photos" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'album-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Allow users to delete their own photos" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'album-photos' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create trigger for new user profiles
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_albums_updated_at
  BEFORE UPDATE ON public.photo_albums
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();