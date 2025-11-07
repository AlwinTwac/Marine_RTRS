<?php

namespace MERS\Repositories;

class UserRepository extends BaseRepository
{
    /**
     * Get all users with optional filters
     */
    public function findAll(array $filters = []): array
    {
        [$whereClause, $params] = $this->buildWhereClause($filters);
        
        $sql = "
            SELECT 
                user_id, username, email, full_name, role, 
                is_active, last_login, created_at, updated_at
            FROM users
            $whereClause
            ORDER BY username ASC
        ";

        return $this->fetchAll($sql, $params);
    }

    /**
     * Find user by ID
     */
    public function findById(int $userId): ?array
    {
        $sql = "
            SELECT 
                user_id, username, email, full_name, role, 
                is_active, last_login, created_at, updated_at
            FROM users 
            WHERE user_id = :user_id
        ";

        return $this->fetchOne($sql, ['user_id' => $userId]);
    }

    /**
     * Find user by username
     */
    public function findByUsername(string $username): ?array
    {
        $sql = "SELECT * FROM users WHERE username = :username";
        return $this->fetchOne($sql, ['username' => $username]);
    }

    /**
     * Find user by email
     */
    public function findByEmail(string $email): ?array
    {
        $sql = "SELECT * FROM users WHERE email = :email";
        return $this->fetchOne($sql, ['email' => $email]);
    }

    /**
     * Create new user
     */
    public function create(array $data): int
    {
        $sql = "
            INSERT INTO users (
                username, email, password_hash, full_name, 
                role, is_active, created_at
            ) VALUES (
                :username, :email, :password_hash, :full_name,
                :role, :is_active, NOW()
            )
        ";

        $this->execute($sql, $data);
        return (int) $this->getLastInsertId();
    }

    /**
     * Update user
     */
    public function update(int $userId, array $data): bool
    {
        $data['user_id'] = $userId;
        $data['updated_at'] = date('Y-m-d H:i:s');

        $sql = "
            UPDATE users SET
                username = :username,
                email = :email,
                full_name = :full_name,
                role = :role,
                is_active = :is_active,
                updated_at = :updated_at
            WHERE user_id = :user_id
        ";

        $stmt = $this->execute($sql, $data);
        return $stmt->rowCount() > 0;
    }

    /**
     * Update user password
     */
    public function updatePassword(int $userId, string $passwordHash): bool
    {
        $sql = "
            UPDATE users SET
                password_hash = :password_hash,
                updated_at = NOW()
            WHERE user_id = :user_id
        ";

        $stmt = $this->execute($sql, [
            'user_id' => $userId,
            'password_hash' => $passwordHash
        ]);

        return $stmt->rowCount() > 0;
    }

    /**
     * Update last login timestamp
     */
    public function updateLastLogin(int $userId): bool
    {
        $sql = "
            UPDATE users SET
                last_login = NOW()
            WHERE user_id = :user_id
        ";

        $stmt = $this->execute($sql, ['user_id' => $userId]);
        return $stmt->rowCount() > 0;
    }

    /**
     * Delete user
     */
    public function delete(int $userId): bool
    {
        $sql = "DELETE FROM users WHERE user_id = :user_id";
        $stmt = $this->execute($sql, ['user_id' => $userId]);
        return $stmt->rowCount() > 0;
    }

    /**
     * Activate/Deactivate user
     */
    public function setActive(int $userId, bool $isActive): bool
    {
        $sql = "
            UPDATE users SET
                is_active = :is_active,
                updated_at = NOW()
            WHERE user_id = :user_id
        ";

        $stmt = $this->execute($sql, [
            'user_id' => $userId,
            'is_active' => $isActive ? 1 : 0
        ]);

        return $stmt->rowCount() > 0;
    }

    /**
     * Get users by role
     */
    public function findByRole(string $role): array
    {
        return $this->findAll(['role' => $role]);
    }

    /**
     * Get active users
     */
    public function findActive(): array
    {
        return $this->findAll(['is_active' => 1]);
    }

    /**
     * Check if username exists
     */
    public function usernameExists(string $username, ?int $excludeUserId = null): bool
    {
        $sql = "SELECT COUNT(*) as count FROM users WHERE username = :username";
        $params = ['username' => $username];

        if ($excludeUserId !== null) {
            $sql .= " AND user_id != :exclude_user_id";
            $params['exclude_user_id'] = $excludeUserId;
        }

        $result = $this->fetchOne($sql, $params);
        return (int) ($result['count'] ?? 0) > 0;
    }

    /**
     * Check if email exists
     */
    public function emailExists(string $email, ?int $excludeUserId = null): bool
    {
        $sql = "SELECT COUNT(*) as count FROM users WHERE email = :email";
        $params = ['email' => $email];

        if ($excludeUserId !== null) {
            $sql .= " AND user_id != :exclude_user_id";
            $params['exclude_user_id'] = $excludeUserId;
        }

        $result = $this->fetchOne($sql, $params);
        return (int) ($result['count'] ?? 0) > 0;
    }

    /**
     * Get user statistics
     */
    public function getStatistics(): array
    {
        $sql = "
            SELECT 
                COUNT(*) as total_users,
                SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_users,
                SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_users,
                SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admin_users,
                SUM(CASE WHEN role = 'operator' THEN 1 ELSE 0 END) as operator_users,
                SUM(CASE WHEN role = 'captain' THEN 1 ELSE 0 END) as captain_users,
                SUM(CASE WHEN role = 'coast_guard' THEN 1 ELSE 0 END) as coast_guard_users,
                SUM(CASE WHEN last_login >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 1 ELSE 0 END) as recent_logins
            FROM users
        ";

        return $this->fetchOne($sql) ?: [];
    }

    /**
     * Get recently active users
     */
    public function findRecentlyActive(int $days = 7): array
    {
        $sql = "
            SELECT 
                user_id, username, email, full_name, role, last_login
            FROM users 
            WHERE last_login >= DATE_SUB(NOW(), INTERVAL :days DAY)
                AND is_active = 1
            ORDER BY last_login DESC
        ";

        return $this->fetchAll($sql, ['days' => $days]);
    }

    /**
     * Search users by name or email
     */
    public function search(string $query): array
    {
        $searchTerm = "%{$query}%";
        
        $sql = "
            SELECT 
                user_id, username, email, full_name, role, 
                is_active, last_login, created_at
            FROM users 
            WHERE (username LIKE :search 
                OR email LIKE :search 
                OR full_name LIKE :search)
                AND is_active = 1
            ORDER BY username ASC
        ";

        return $this->fetchAll($sql, ['search' => $searchTerm]);
    }

    /**
     * Count total users
     */
    public function count(array $filters = []): int
    {
        [$whereClause, $params] = $this->buildWhereClause($filters);
        
        $sql = "SELECT COUNT(*) as total FROM users $whereClause";
        $result = $this->fetchOne($sql, $params);
        
        return (int) ($result['total'] ?? 0);
    }
}
