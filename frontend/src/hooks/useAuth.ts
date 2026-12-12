import { useAppContext } from '../app/providers';

export function useAuth() {
  const {
    session,
    user,
    authLoading,
    refreshUser,
    signInWithCredentials,
    signInDemo,
    switchSessionRoleView,
    registerAccount,
    registerDemo,
    signOut,
  } = useAppContext();
  return {
    session,
    user,
    authLoading,
    isAuthenticated: Boolean(user),
    refreshUser,
    signInWithCredentials,
    signInDemo,
    switchSessionRoleView,
    registerAccount,
    registerDemo,
    signOut,
  };
}
