-- CreateTable
CREATE TABLE "certifications" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "issuer" TEXT NOT NULL,
    "issued_on" DATETIME,
    "expires_on" DATETIME,
    "credential_id" TEXT,
    "credential_url" TEXT,
    "notes" TEXT,
    "original_name" TEXT,
    "stored_name" TEXT,
    "mime_type" TEXT,
    "size_bytes" INTEGER,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "certifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "certifications_user_id_expires_on_idx" ON "certifications"("user_id", "expires_on");
