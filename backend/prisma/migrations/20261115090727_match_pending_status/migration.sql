-- B15: Eşleşmeye "bildirim bekliyor" (pending) durumu.
-- PostgreSQL yeni enum değerinin aynı işlemde kullanılmasına izin vermez; varsayılan değer ve
-- mevcut verinin güncellenmesi bir sonraki migration'dadır (match_pending_backfill).

-- AlterEnum
ALTER TYPE "MatchStatus" ADD VALUE 'pending' BEFORE 'notified';
