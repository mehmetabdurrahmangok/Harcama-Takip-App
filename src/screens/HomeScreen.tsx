import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  Button,
  Alert,
  TextInput,
  TouchableOpacity, // YENİ: Sil butonu için
  StyleSheet, // YENİ: Kodun daha temiz görünmesi için
} from 'react-native';
import { supabase } from '../lib/supabase';
import { TransactionWithCategory, Category } from '../types'; // YENİ: Category tipini de import et
import { useFocusEffect } from '@react-navigation/native';
import { Picker } from '@react-native-picker/picker'; // YENİ: Picker'ı import et

export default function HomeScreen() {
  const [transactions, setTransactions] = useState<TransactionWithCategory[]>([]);
  const [loading, setLoading] = useState(false);

  // Form için state'ler
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');

  // --- YENİ State'ler ---
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  // --- Bitiş ---

  // Ekran her açıldığında verileri çek
  useFocusEffect(
    useCallback(() => {
      fetchTransactions();
      fetchCategories(); // YENİ: Kategorileri de çek
    }, [])
  );

  // READ: Harcamaları çek (Mevcut fonksiyon)
  const fetchTransactions = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('transactions')
      .select('*, categories ( id, name, type )')
      .order('created_at', { ascending: false });

    if (error) {
      Alert.alert('Hata', error.message);
    } else if (data) {
      setTransactions(data as TransactionWithCategory[]);
    }
    setLoading(false);
  };

  // --- YENİ FONKSİYON: Kategorileri Çek ---
  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('type', 'expense'); // Sadece 'harcama' tipi kategorileri getir

    if (error) {
      Alert.alert('Kategori Hatası', error.message);
    } else if (data) {
      setCategories(data);
      // Kategoriler yüklendiğinde varsayılan olarak ilkini seç
      if (data.length > 0) {
        setSelectedCategoryId(data[0].id);
      }
    }
  };
  // --- Bitiş ---

  // CREATE: Yeni harcama ekle (GÜNCELLENDİ)
  const handleAddTransaction = async () => {
    // YENİ: Kategori seçilmiş mi diye kontrol et
    if (!description || !amount || !selectedCategoryId) {
      Alert.alert('Eksik Bilgi', 'Açıklama, tutar ve kategori zorunludur.');
      return;
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      Alert.alert('Hata', 'Kullanıcı bulunamadı.');
      return;
    }

    const { error } = await supabase.from('transactions').insert({
      description: description,
      amount: parseFloat(amount),
      user_id: user.id,
      category_id: selectedCategoryId, // GÜNCELLENDİ: Artık hardcoded '1' değil
    });

    if (error) {
      Alert.alert('Hata', error.message);
    } else {
      Alert.alert('Başarılı', 'Harcama eklendi!');
      setDescription('');
      setAmount('');
      fetchTransactions(); // Listeyi yenile
    }
  };

  // --- YENİ FONKSİYON: Harcamayı Sil ---
  const handleDeleteTransaction = async (id: number) => {
    // Önce kullanıcıya sor
    Alert.alert(
      'Silmek istediğine emin misin?',
      'Bu işlem geri alınamaz.',
      [
        {
          text: 'İptal',
          style: 'cancel',
        },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            // Veritabanından sil
            const { error } = await supabase
              .from('transactions')
              .delete()
              .eq('id', id);

            if (error) {
              Alert.alert('Hata', error.message);
            } else {
              // Başarılıysa, state'den de sil (tekrar fetch etmeye gerek yok)
              setTransactions((currentTransactions) =>
                currentTransactions.filter((t) => t.id !== id)
              );
              Alert.alert('Başarılı', 'Harcama silindi.');
            }
          },
        },
      ]
    );
  };
  // --- Bitiş ---

  // Çıkış Fonksiyonu (Mevcut fonksiyon)
  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  // --- YENİ: FlatList'in her bir satırı için render fonksiyonu ---
  // (Daha temiz olması için dışarı çıkardık)
  const renderTransactionItem = ({ item }: { item: TransactionWithCategory }) => (
    <View style={styles.itemContainer}>
      <View style={styles.itemInfo}>
        <Text style={styles.itemDescription}>{item.description}</Text>
        <Text style={styles.itemAmount}>- {item.amount} TL</Text>
        <Text style={styles.itemCategory}>
          Kategori: {item.categories?.name || 'Bilinmiyor'}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteTransaction(item.id)}
      >
        <Text style={styles.deleteButtonText}>Sil</Text>
      </TouchableOpacity>
    </View>
  );
  // --- Bitiş ---

  return (
    <View style={styles.container}>
      {/* Yeni Harcama Formu (GÜNCELLENDİ) */}
      <View style={styles.formContainer}>
        <TextInput
          placeholder="Açıklama (örn: Öğle Yemeği)"
          value={description}
          onChangeText={setDescription}
          style={styles.input}
        />
        <TextInput
          placeholder="Tutar (örn: 150.50)"
          value={amount}
          onChangeText={setAmount}
          keyboardType="numeric"
          style={styles.input}
        />
        
        {/* --- YENİ: Kategori Seçici --- */}
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={selectedCategoryId}
            onValueChange={(itemValue) => setSelectedCategoryId(itemValue)}
          >
            {categories.map((category) => (
              <Picker.Item
                key={category.id}
                label={category.name}
                value={category.id}
              />
            ))}
          </Picker>
        </View>
        {/* --- Bitiş --- */}
        
        <Button title="Harcama Ekle" onPress={handleAddTransaction} />
      </View>

      {/* Harcama Listesi (GÜNCELLENDİ) */}
      <FlatList
        data={transactions}
        refreshing={loading}
        onRefresh={fetchTransactions}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderTransactionItem} // YENİ: renderItem fonksiyonunu kullan
        ListEmptyComponent={<Text>Henüz harcama yok.</Text>}
      />

      {/* Çıkış Yap Butonu */}
      <View style={styles.logoutButton}>
        <Button title="Çıkış Yap" color="red" onPress={handleLogout} />
      </View>
    </View>
  );
}

// --- YENİ: StyleSheet ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 10,
  },
  formContainer: {
    padding: 10,
    backgroundColor: '#f0f0f0',
    marginBottom: 10,
    borderRadius: 8,
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    marginBottom: 10,
    borderRadius: 5,
  },
  pickerContainer: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    marginBottom: 10,
  },
  itemContainer: {
    padding: 15,
    borderBottomWidth: 1,
    borderColor: '#eee',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
  },
  itemDescription: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  itemAmount: {
    fontSize: 18,
    color: '#c0392b', // Kırmızı
  },
  itemCategory: {
    color: 'gray',
    fontSize: 12,
  },
  deleteButton: {
    padding: 10,
    backgroundColor: '#e74c3c', // Kırmızı
    borderRadius: 5,
  },
  deleteButtonText: {
    color: 'white',
    fontSize: 12,
  },
  logoutButton: {
    marginTop: 10,
  },
});