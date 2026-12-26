-- CreateTable
CREATE TABLE "holiday_progress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "season" TEXT NOT NULL,
    "found" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "mandarins" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "holiday_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "holiday_progress_userId_season_key" ON "holiday_progress"("userId", "season");

-- AddForeignKey
ALTER TABLE "holiday_progress" ADD CONSTRAINT "holiday_progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
