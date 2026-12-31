-- T6: at most one like, save and follow per pair, and one live plain repost per user and post.
-- One transaction: any error rolls everything back, also the deletes.
BEGIN;

-- An old backend that still runs must not add a new duplicate before the indexes exist. Reads still work.
LOCK TABLE "Like", "SavedPosts", "Follow", "Post" IN SHARE ROW EXCLUSIVE MODE;

-- Remove the rows the new rules would refuse. Of each pair the lowest id stays.
DELETE FROM "Like" a USING "Like" b
  WHERE a."userId" = b."userId" AND a."postId" = b."postId" AND a.id > b.id;

DELETE FROM "SavedPosts" a USING "SavedPosts" b
  WHERE a."userId" = b."userId" AND a."postId" = b."postId" AND a.id > b.id;

DELETE FROM "Follow" WHERE "followerId" = "followingId";

DELETE FROM "Follow" a USING "Follow" b
  WHERE a."followerId" = b."followerId" AND a."followingId" = b."followingId" AND a.id > b.id;

-- A repost is a post, which other rows can point to. So a double one is only marked deleted, like an undo.
UPDATE "Post" a SET "deletedAt" = now() FROM "Post" b
  WHERE a."userId" = b."userId" AND a."rePostId" = b."rePostId" AND a.id > b.id
    AND a."desc" IS NULL AND a."parentPostId" IS NULL AND a."deletedAt" IS NULL
    AND b."desc" IS NULL AND b."parentPostId" IS NULL AND b."deletedAt" IS NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Like_userId_postId_key" ON "Like"("userId", "postId");

-- CreateIndex
CREATE UNIQUE INDEX "SavedPosts_userId_postId_key" ON "SavedPosts"("userId", "postId");

-- CreateIndex
CREATE UNIQUE INDEX "Follow_followerId_followingId_key" ON "Follow"("followerId", "followingId");

-- Partial, so quotes (they have text) and undone reposts (deletedAt is set) are not limited.
-- Prisma cannot describe it in schema.prisma, so it is only here. The same is true for the CHECK below.
CREATE UNIQUE INDEX "Post_plain_repost_key" ON "Post"("userId", "rePostId")
  WHERE "rePostId" IS NOT NULL AND "desc" IS NULL AND "parentPostId" IS NULL AND "deletedAt" IS NULL;

ALTER TABLE "Follow" ADD CONSTRAINT "Follow_no_self_follow" CHECK ("followerId" <> "followingId");

COMMIT;
