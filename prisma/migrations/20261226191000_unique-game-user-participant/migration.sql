-- CreateIndex
CREATE UNIQUE INDEX "participants_gameId_userId_key" ON "participants"("gameId", "userId");
