-- AlterTable
ALTER TABLE "participants" ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- для уже вступивших точной даты нет, берем дату создания игры
UPDATE "participants" AS p
SET "createdAt" = g."createdAt"
FROM "games" AS g
WHERE p."gameId" = g."id";
