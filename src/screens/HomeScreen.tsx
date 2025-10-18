import React, { useState } from 'react'; // Artık useEffect/useCallback/useFocusEffect YOK
import {
  View,
  Text,
  FlatList,
  Button,
  Alert,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator, // Yükleniyor göstergesi için
} from 'react-native';
import { Picker } from '@react-native-picker/picker';

// 1. İKİ merkezi departmandan da kimlik (hook) alıyoruz
import { useAuth } from '../context/AuthContext';
import { useTransactions } from '../context/TransactionsContext';
import { TransactionWithCategory } from '../types';

export default function HomeScreen() {
  // 2. Departmanlardan tüm "akıllı" verileri ve fonksiyonları çekiyoruz
  const { logout } = useAuth();
  const {
    transactions,
    categories,
    loading,
    addTransaction,
    deleteTransaction,
    fetchTransactions, // Listeyi yenilemek için
  } = useTransactions();

  // 3. SADECE formun geçici verileri için 'aptal' state'ler kaldı
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);

  // 4. KATEGORİLER GÜNCELLEMESİ
  // Kategoriler yüklendiğinde 'selectedCategoryId' state'ini güncelle
  // Bu, Picker'ın ilk kategoriyi seçmesini sağlar
  React.useEffect(() => {
    if (categories.length > 0 && selectedCategoryId === null) {
      setSelectedCategoryId(categories[0].id);
    }
  }, [categories, selectedCategoryId]);

  // 5. 'Ekle' fonksiyonu "aptallaştı"
  const handleAddPress = async () => {
    if (!description || !amount || !selectedCategoryId) {
      Alert.alert('Eksik Bilgi', 'Açıklama, tutar ve kategori zorunludur.');
      return;
    }

    try {
      // Sadece merkezi departmanı arıyoruz: "Hey, bu veriyi ekle!"
      await addTransaction(
        description,
        parseFloat(amount),
        selectedCategoryId
      );
      // Başarılıysa formu temizle
      setDescription('');
      setAmount('');
    } catch (error: any) {
      Alert.alert('Hata', error.message); // Hata gelirse göster
    }
  };

  // 6. 'Sil' fonksiyonu "aptallaştı"
  const handleDeletePress = (id: number) => {
    Alert.alert(
      'Silmek istediğine emin misin?',
      'Bu işlem geri alınamaz.',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              // Sadece merkezi departmanı arıyoruz: "Hey, bu ID'yi sil!"
              await deleteTransaction(id);
            } catch (error: any) {
              Alert.alert('Hata', error.message);
            }
          },
        },
      ]
    );
  };

  // 7. Render kısmı neredeyse aynı, sadece context'ten gelen verileri kullanıyor
  const renderTransactionItem = ({
    item,
  }: {
    item: TransactionWithCategory;
  }) => (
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
        onPress={() => handleDeletePress(item.id)}
      >
        <Text style={styles.deleteButtonText}>Sil</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Yeni Harcama Formu */}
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
        <Button title="Harcama Ekle" onPress={handleAddPress} />
      </View>

      {/* Harcama Listesi */}
      <FlatList
        data={transactions}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderTransactionItem}
        refreshing={loading} // Yenileme durumunu context'ten al
        onRefresh={fetchTransactions} // Yenileme fonksiyonunu context'ten al
        ListEmptyComponent={
          loading ? (
            <ActivityIndicator size="large" style={{ marginTop: 20 }} />
          ) : (
            <Text>Henüz harcama yok.</Text>
          )
        }
      />

      {/* Çıkış Yap Butonu */}
      <View style={styles.logoutButton}>
        <Button title="Çıkış Yap" color="red" onPress={logout} />
      </View>
    </View>
  );
}

// Stillerde değişiklik yok (kopyalayıp yapıştırabilirsiniz)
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