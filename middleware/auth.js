// Only logged-in users can pass
   function requireLogin(req, res, next) {
     if (!res.locals.currentUser) return res.redirect('/login');
     next();
   }

   // Staff, Admin, or Super Admin can view & manage orders
   function requireOrderManager(req, res, next) {
     if (!res.locals.currentUser) return res.redirect('/login');
     const allowed = ['staff', 'admin', 'superadmin'];
     if (!allowed.includes(res.locals.currentUser.role)) {
       return res.status(403).send('Access denied. Order managers only.');
     }
     next();
   }

   // Only Super Admin (or Admin) can manage products, stock, and team roles
   function requireSuperAdmin(req, res, next) {
     if (!res.locals.currentUser) return res.redirect('/login');
     const allowed = ['admin', 'superadmin'];
     if (!allowed.includes(res.locals.currentUser.role)) {
       return res.status(403).send('Access denied. Super Admin only.');
     }
     next();
   }

   // Backwards-compatible alias
   const requireAdmin = requireSuperAdmin;

   module.exports = { requireLogin, requireOrderManager, requireSuperAdmin, requireAdmin };