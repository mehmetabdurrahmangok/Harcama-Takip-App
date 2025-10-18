import React, { createContext, useState, useEffect, useContext, Children } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';


// oturum verilerinin nasıl tutulacağı 
interface AuthContextType {
  session: Session | null;
  user: User | null;
  loading: boolean;
  logout: () => Promise<void>; // Çıkış fonksiyonunu da buraya ekledik
}

// yukarıdaki interface göre bir context oluşturduk
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);


  useEffect (() => {
    setLoading(true);
    // 1. mevcut oturumu çek
    supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
    });

    // 2. oturumdaki değişiklikleri (giriş ve çıkış) dinle
    const { data: authListener } = supabase.auth.onAuthStateChange(
        (_event, session) => {
            setSession(session);
            setUser(session?.user ?? null);
            setLoading(false)
        }
    );
    // 3. Component kaldırıldığında (unmount) dinleyiciyi temizle
    return () => {
        authListener.subscription.unsubscribe();
    };
  }, []);

  // çıkış fonksiyonu
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };


  // 4. Arşive konulacak verileri ve fonksiyonları tek bir objede topluyoruz
  const value = {
    session,
    user,
    loading,
    logout: handleLogout,
  };

  // 5. Yükleme (session kontrolü) hala sürüyorsa, uygulamayı gösterme.
  // Bu, App.tsx'teki if (loading) kontrolünün yerini alır.
  if (loading) {
    return null; // (Dilersen buraya bir Yükleniyor... ekranı koyabilirsin)
  }

  // 6. Yükleme bittiyse, verilerle dolu Arşiv Odası'nı (Provider)
  // ve altındaki bileşenleri (children) render et.
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;

}
// Bu, ekranların arşive kolayca erişmesi için bir kısayol.
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    // Bu hatayı alıyorsan, <AuthProvider> ile sarmalamayı unutmuşsundur
    throw new Error('useAuth, AuthProvider içinde kullanılmalıdır');
  }
  return context;
};
