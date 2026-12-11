const { UserRole } = require("@prisma/client");
const { authorizeRoles } = require("./auth.middleware");

const adminMiddleware = authorizeRoles(UserRole.ADMIN);

module.exports = adminMiddleware;
