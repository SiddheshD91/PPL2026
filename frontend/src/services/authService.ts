import type { User } from '@supabase/supabase-js';
import { requireSupabase, supabase } from '../config/supabase';

export const login = async (email: string, password: string) => {
  const { data, error } = await requireSupabase().auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data.user;
};

export const logout = async () => {
  const { error } = await requireSupabase().auth.signOut();
  if (error) throw new Error(error.message);
};

export const getCurrentUser = async (): Promise<User | null> => {
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user;
};
