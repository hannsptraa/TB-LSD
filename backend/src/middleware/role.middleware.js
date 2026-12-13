// Memeriksa apakah role pengguna mempunyai izin
export const authorizeRoles = (...allowedRoles) => {

    return (req, res, next) => {

        // Pastikan pengguna sudah terautentikasi
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Silakan login terlebih dahulu.',
                data: null
            });
        }

        // Periksa role pengguna
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Kamu tidak memiliki akses ke fitur ini.',
                data: null
            });
        }

        // Izin diberikan
        return next();
    };
};