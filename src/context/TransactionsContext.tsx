import React, {
  createContext,
  useState,
  useEffect,
  useContext,
  useCallback, // Bunu kullanacağız
} from 'react';
import { supabase } from '../lib/supabase';
import { TransactionWithCategory, Category } from '../types';
import { useAuth } from './AuthContext'; // YENİ: Auth departmanına ihtiyacımız var!

// 1. Departmanın "Arşiv Odası"nda ne tür veriler olacak?
interface TransactionsContextType {
  transactions: TransactionWithCategory[];
  categories: Category[];
  loading: boolean;
  addTransaction: (
    description: string,
    amount: number,
    categoryId: number
  ) => Promise<void>; // Ekleme fonksiyonu
  deleteTransaction: (id: number) => Promise<void>; // Silme fonksiyonu
  fetchTransactions: () => Promise<void>; // Yenileme için
}

// 2. Arşiv Odası'nı (Context) oluştur
const TransactionsContext = createContext<TransactionsContextType | undefined>(
  undefined
);

// 3. Departman Yöneticisini (Provider) oluştur
export const TransactionsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  // HomeScreen'deki tüm state'leri buraya taşıdık
  const [transactions, setTransactions] = useState<TransactionWithCategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);

  // ÖNEMLİ: Hangi kullanıcının harcamasını çekeceğimizi bilmek için
  // 'Vatandaşlık İşleri' departmanından 'user' bilgisini alıyoruz.
  const { user } = useAuth();

  // HomeScreen'deki 'fetchCategories' fonksiyonunu buraya taşıdık
  const fetchCategories = useCallback(async () => {
    if (!user) return; // Kullanıcı yoksa işlem yapma

    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('type', 'expense');

    if (error) {
      console.error('Kategori hatası:', error.message);
    } else if (data) {
      setCategories(data);
    }
  }, [user]); // 'user' değişirse bu fonksiyon yeniden oluşur

  // HomeScreen'deki 'fetchTransactions' fonksiyonunu buraya taşıdık
  // VE GÜNCELLEDİK: Artık 'user.id'ye göre filtreliyor
  const fetchTransactions = useCallback(async () => {
    if (!user) return; // Kullanıcı yoksa işlem yapma

    setLoading(true);
    const { data, error } = await supabase
      .from('transactions')
      .select('*, categories ( id, name, type )')
      .eq('user_id', user.id) // SADECE BU KULLANICININ VERİSİNİ GETİR
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Harcama hatası:', error.message);
    } else if (data) {
      setTransactions(data as TransactionWithCategory[]);
    }
    setLoading(false);
  }, [user]); // 'user' değişirse (giriş yaparsa) bu fonksiyon yeniden oluşur

  // Kullanıcı giriş yaptığında verileri otomatik çek
  useEffect(() => {
    if (user) {
      fetchTransactions();
      fetchCategories();
    }
  }, [user, fetchTransactions, fetchCategories]); // user veya fonksiyonlar değişirse çalış

  // HomeScreen'deki 'handleAddTransaction' fonksiyonunu buraya taşıdık
  // Artık form state'lerini parametre olarak alıyor
  const addTransaction = async (
    description: string,
    amount: number,
    categoryId: number
  ) => {
    if (!user) throw new Error('Kullanıcı bulunamadı');

    const { error } = await supabase.from('transactions').insert({
      description: description,
      amount: amount,
      category_id: categoryId,
      user_id: user.id,
    });

    if (error) {
      throw new Error(error.message); // Hata fırlat, ekran yakalasın
    } else {
      // Başarılıysa, listeyi yenile
      await fetchTransactions();
    }
  };

  // HomeScreen'deki 'handleDeleteTransaction' fonksiyonunu buraya taşıdık
  const deleteTransaction = async (id: number) => {
    const { error } = await supabase.from('transactions').delete().eq('id', id);

    if (error) {
      throw new Error(error.message); // Hata fırlat, ekran yakalasın
    } else {
      // Başarılıysa, state'den de sil (daha hızlı UI tepkisi için)
      setTransactions((currentTransactions) =>
        currentTransactions.filter((t) => t.id !== id)
      );
    }
  };

  // 4. Arşive konulacak verileri ve fonksiyonları topluyoruz
  const value = {
    transactions,
    categories,
    loading,
    addTransaction,
    deleteTransaction,
    fetchTransactions, // Listeyi yenilemek için bunu da veriyoruz
  };

  return (
    <TransactionsContext.Provider value={value}>
      {children}
    </TransactionsContext.Provider>
  );
};

// 5. Vatandaşların Kimliği (Custom Hook)
export const useTransactions = () => {
  const context = useContext(TransactionsContext);
  if (context === undefined) {
    throw new Error('useTransactions, TransactionsProvider içinde kullanılmalıdır');
  }
  return context;
};