DROP POLICY IF EXISTS "Anyone views club photos" ON storage.objects;
CREATE POLICY "Published club photos are viewable"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (
  bucket_id = 'club-photos'
  AND EXISTS (
    SELECT 1
    FROM public.club_photos AS gallery
    WHERE gallery.path = storage.objects.name
  )
);