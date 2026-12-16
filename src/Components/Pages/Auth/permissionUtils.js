
import { SidebarData } from "../../Sidebar/Sidebardata";

// Get route path using permission name
export const getPathByPermission = (permissionName) => {

    const findPath = (items) => {
        for (const item of items) {

            // Exact permission match
            if (
                item.permission === permissionName &&
                item.path &&
                item.path !== "#"
            ) {
                return item.path;
            }

            // Search nested children
            if (item.children?.length) {
                const childPath = findPath(item.children);

                if (childPath) {
                    return childPath;
                }
            }
        }

        return null;
    };

    return findPath(SidebarData());
};
