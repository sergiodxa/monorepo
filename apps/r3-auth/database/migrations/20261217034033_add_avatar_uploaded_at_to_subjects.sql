-- AddAvatarUploadedAtToSubjects: adds avatar_uploaded_at to subjects.

ALTER TABLE "subjects" ADD COLUMN "avatar_uploaded_at" INTEGER;
