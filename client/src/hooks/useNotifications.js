 import { useInfiniteQuery } from '@tanstack/react-query';
 import apiClient from '@/services/axios';
 const fetchNotifications = async ({ pageParam = 1 }) => {
   const { data } = await apiClient.get(`/notifications?page=${pageParam}&limit=10`);
   if (Array.isArray(data)) {
     return { notifications: data, pagination: { page: pageParam, totalPages: 1 } };
   }
   return data;
 };
 export function useNotifications() {
   return useInfiniteQuery({
     queryKey: ['notifications'],
     queryFn: fetchNotifications,
     initialPageParam: 1,
     getNextPageParam: (lastPage) => {
       const pagination = lastPage?.pagination;
       if (!pagination) return undefined;
       const { page, totalPages } = pagination;
       return page < totalPages ? page + 1 : undefined;
     },
      select: (data) => ({
        notifications: data.pages.flatMap((page) => page.notifications || []),
        hasMore:
          data.pages.length > 0
            ? (data.pages[data.pages.length - 1]?.pagination?.page ?? 1) <
              (data.pages[data.pages.length - 1]?.pagination?.totalPages ?? 1)
            : false,
      }),
   });
 }

// 
// import { useInfiniteQuery } from '@tanstack/react-query';
// import apiClient from '@/services/axios';
// 
// Clean up the fetch function - your backend ALREADY returns the right shape!
// const fetchNotifications = async ({ pageParam = 1 }) => {
  // const { data } = await apiClient.get('/notifications', { 
    // params: { page: pageParam, limit: 10 } 
  // });
  // 
  // Your backend returns: { success: true, notifications: [...], total, page, pages }
  // We just return it directly.
  // return data;
// };
// 
// export function useNotifications() {
  // return useInfiniteQuery({
    // queryKey: ['notifications'],
    // queryFn: fetchNotifications,
    // initialPageParam: 1,
    // getNextPageParam: (lastPage) => {
      // Your backend sends { page: 1, pages: 5 } directly on the root
      // const currentPage = lastPage?.page ?? 1;
      // const totalPages = lastPage?.pages ?? 1;
      // return currentPage < totalPages ? currentPage + 1 : undefined;
    // },
    // ❌ REMOVE the "select" option entirely!
    // The NotificationsPage already handles flattening data.pages perfectly.
  // });
// }