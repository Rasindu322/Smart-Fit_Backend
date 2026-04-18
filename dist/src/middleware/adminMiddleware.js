const getAdminConfig = () => {
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const adminUsernames = (process.env.ADMIN_USERNAMES || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  return {
    adminEmails,
    adminUsernames,
    adminConfigured: adminEmails.length > 0 || adminUsernames.length > 0,
  };
};

const isAdminUser = (user) => {
  if (!user) return false;

  // DB flag (optional; older documents may not have it)
  if (user.isAdmin === true) return true;

  const { adminEmails, adminUsernames, adminConfigured } = getAdminConfig();
  if (!adminConfigured) {
    // If admin lists are not configured, only users explicitly marked as `isAdmin: true` are admins.
    return false;
  }

  if (user.email && adminEmails.includes(String(user.email).trim().toLowerCase())) return true;
  if (user.name && adminUsernames.includes(String(user.name).trim().toLowerCase())) return true;

  return false;
};

const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Not authorized, missing token user" });
  }

  if (!isAdminUser(req.user)) {
    return res.status(403).json({ message: "Not authorized, admin access required" });
  }

  return next();
};

module.exports = { requireAdmin, isAdminUser, getAdminConfig };

