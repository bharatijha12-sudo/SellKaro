import { useAppContext } from '../app/providers';

export function useAuth() {
  const { session, user, signInDemo, registerDemo, signOut } = useAppContext();
  return {
    session,
    user,
    isAuthenticated: Boolean(user),
    signInDemo,
    registerDemo,
    signOut,
  };
}
