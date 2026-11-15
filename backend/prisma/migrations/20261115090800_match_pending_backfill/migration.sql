-- B15: Eşleşmeler artık "pending" doğar; e-postası başarıyla gidince "notified" olur.

-- AlterTable
ALTER TABLE "matches" ALTER COLUMN "status" SET DEFAULT 'pending';

-- Eski kayıtlar: e-postası hiç gitmemiş (notified_at boş) eşleşmeler "pending" olur.
UPDATE "matches" SET "status" = 'pending' WHERE "status" = 'notified' AND "notified_at" IS NULL;
