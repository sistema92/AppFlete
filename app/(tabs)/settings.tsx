import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';


import * as ImagePicker from 'expo-image-picker';

import { API_URL } from '../../config';

const { width } = Dimensions.get('window');

export default function Settings() {
  const router = useRouter();
  
  // --- ESTADOS DE INFORMACIÓN ---
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [document, setDocument] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [storageUser, setStorageUser] = useState<{ name?: string; email?: string } | null>(null);

  // --- ESTADOS DE CONTROL ---
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);


  // --- CARGA DE DATOS ---
const loadData = async () => {
  try {
    const token = await AsyncStorage.getItem('userToken');
    const [profileRes, userString] = await Promise.all([
      axios.get(`${API_URL}/user/profile`, { headers: { Authorization: `Bearer ${token}` } }),
      AsyncStorage.getItem('user')
    ]);

    setFirstName(profileRes.data.data.first_name || '');
    setLastName(profileRes.data.data.last_name || '');
    setDocument(profileRes.data.data.document || '');
    setPhone(profileRes.data.data.phone || '');
    setAddress(profileRes.data.data.address || '');
    setProfileImage(profileRes.data.profile_image || null);

    if (userString) setStorageUser(JSON.parse(userString));
    
  } catch (error) {
    console.error('Error al cargar perfil:', error);
  } finally {
    setLoading(false);
    setRefreshing(false);
  }
};

useEffect(() => { loadData(); }, []);

const onRefresh = useCallback(() => {
  setRefreshing(true);
  loadData();
}, []);

// --- SELECCIONAR FOTO ---
const pickImage = async () => {
  // Solicitar permisos primero (buena práctica)
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permiso denegado', 'Necesitamos acceso a tus fotos para cambiar el perfil.');
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    // Cambiamos MediaType.photo por MediaTypeOptions.IMAGES
    mediaTypes: ImagePicker.MediaTypeOptions.Images, 
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.5, // 0.5 es mejor para móviles y fletes
  });

  if (!result.canceled && result.assets && result.assets.length > 0) {
    setProfileImage(result.assets[0].uri);
  }
};


const handleSave = async () => {
  setSaveLoading(true);
  try {
    const token = await AsyncStorage.getItem('userToken');
    const formData = new FormData();

    // Campos de texto
    formData.append('first_name', firstName);
    formData.append('last_name', lastName);
    formData.append('document', document);
    formData.append('phone', phone);
    formData.append('address', address);

    // Verificamos si hay una imagen seleccionada localmente (uri que empieza con file:// o similar)
    if (profileImage && (profileImage.startsWith('file') || profileImage.startsWith('content'))) {
      const uriParts = profileImage.split('.');
      const fileType = uriParts[uriParts.length - 1];

      formData.append('profile_image', {
        uri: profileImage,
        name: `profile_${Date.now()}.${fileType}`, // Nombre único
        type: `image/${fileType === 'jpg' ? 'jpeg' : fileType}`,
      } as any);
    }

    const response = await axios.post(`${API_URL}/user/profile`, formData, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'multipart/form-data',
      },
    });

    Alert.alert('Éxito', 'Perfil y foto actualizados correctamente');
    setIsModalVisible(false);
    loadData(); // Esto refrescará la imagen con la URL del servidor
  } catch (error) {
    console.error(error);
    Alert.alert('Error', 'No se pudo guardar la información');
  } finally {
    setSaveLoading(false);
  }
};

  const handleLogout = async () => {
    Alert.alert('Cerrar Sesión', '¿Estás seguro de que quieres salir?', [
      { text: 'Cancelar', style: 'cancel' },
      { 
        text: 'Cerrar Sesión', 
        style: 'destructive',
        onPress: async () => {
          try {
            const token = await AsyncStorage.getItem('userToken');
            if (token) await axios.post(`${API_URL}/logout`, {}, { headers: { Authorization: `Bearer ${token}` } });
          } catch (e) {} finally {
            await AsyncStorage.clear();
            router.replace('/');
          }
        }
      }
    ]);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#007AFF']} />}
      >
        {/* HEADER MODERNO */}
        <View style={styles.headerSection}>
          <View style={styles.avatarWrapper}>
  {profileImage ? (
    <Image source={{ uri: profileImage }} style={styles.avatarImage} />
  ) : (
    <View style={styles.avatarGradient}>
      <Ionicons name="person" size={50} color="#fff" />
    </View>
  )}
</View>


          <Text style={styles.userName}>{storageUser?.name || 'Usuario'}</Text>
          <Text style={styles.userEmail}>{storageUser?.email || 'usuario@correo.com'}</Text>
        </View>

        {/* TARJETA DE INFORMACIÓN */}
        <View style={styles.infoCard}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>DATOS PERSONALES</Text>
            <TouchableOpacity onPress={() => setIsModalVisible(true)}>
                <Text style={styles.editLink}>Editar</Text>
            </TouchableOpacity>
          </View>

          <InfoRow icon="person-outline" label="Nombre" value={firstName ? `${firstName} ${lastName}` : 'No definido'} />
          <InfoRow icon="id-card-outline" label="Documento" value={document || 'No registrado'} />
          <InfoRow icon="phone-portrait-outline" label="Teléfono" value={phone || 'Sin teléfono'} />
          <InfoRow icon="location-outline" label="Residencia" value={address || 'Sin dirección'} />
        </View>

        {/* SECCIÓN DE SEGURIDAD / CUENTA */}
        <View style={styles.infoCard}>
          <Text style={styles.cardTitle}>CUENTA</Text>
          <TouchableOpacity style={styles.logoutRow} onPress={handleLogout}>
            <View style={[styles.iconCircle, { backgroundColor: '#FF3B3015' }]}>
              <Ionicons name="log-out-outline" size={20} color="#FF3B30" />
            </View>
            <Text style={styles.logoutText}>Cerrar Sesión</Text>
            <Ionicons name="chevron-forward" size={18} color="#ccc" />
          </TouchableOpacity>
        </View>
        
        <Text style={styles.versionText}>Versión 1.0.2 (2026)</Text>
      </ScrollView>

      {/* MODAL DE EDICIÓN - ESTILO FORMULARIO DASHBOARD */}
      <Modal visible={isModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalTopHeader}>
              <Text style={styles.modalTitle}>Editar Perfil</Text>
              <TouchableOpacity onPress={() => setIsModalVisible(false)}>
                <Ionicons name="close-circle" size={30} color="#E5E5EA" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>


              {/* Imagen de perfil editable */}
  <View style={styles.inputGroup}>
    <Text style={styles.label}>Foto de Perfil</Text>
    <TouchableOpacity onPress={pickImage} style={styles.imagePicker}>
      {profileImage ? (
        <Image source={{ uri: profileImage }} style={styles.avatarImage} />
      ) : (
        <View style={styles.avatarPlaceholder}>
          <Ionicons name="camera" size={30} color="#999" />
          <Text style={{ color: '#999', marginTop: 5 }}>Seleccionar foto</Text>
        </View>
      )}
    </TouchableOpacity>
  </View>


              <View style={styles.inputGroup}>
                <Text style={styles.label}>Nombre</Text>
                <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} placeholder="Tu nombre" placeholderTextColor="#999" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Apellido</Text>
                <TextInput style={styles.input} value={lastName} onChangeText={setLastName} placeholder="Tu apellido" placeholderTextColor="#999" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Documento de Identidad</Text>
                <TextInput style={styles.input} value={document} onChangeText={setDocument} placeholder="DNI / Pasaporte" placeholderTextColor="#999" keyboardType="numeric" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Teléfono de Contacto</Text>
                <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="+54 11..." placeholderTextColor="#999" keyboardType="phone-pad" />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Dirección Particular</Text>
                <TextInput style={styles.input} value={address} onChangeText={setAddress} placeholder="Calle, ciudad..." placeholderTextColor="#999" />
              </View>

              <TouchableOpacity style={styles.btnSave} onPress={handleSave} disabled={saveLoading}>
                {saveLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnSaveText}>Guardar Cambios</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// Sub-componente para filas de información
const InfoRow = ({ icon, label, value }: any) => (
  <View style={styles.infoRow}>
    <View style={styles.iconCircle}>
      <Ionicons name={icon} size={18} color="#007AFF" />
    </View>
    <View style={styles.infoTextContainer}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>{value}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: 40 },
  
  // Header Section
  headerSection: { 
    backgroundColor: '#fff', 
    alignItems: 'center', 
    paddingTop: 60, 
    paddingBottom: 30, 
    borderBottomLeftRadius: 40, 
    borderBottomRightRadius: 40,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  avatarWrapper: { marginBottom: 15 },
  avatarGradient: { 
    width: 100, 
    height: 100, 
    borderRadius: 50, 
    backgroundColor: '#007AFF', 
    justifyContent: 'center', 
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#1c1c1e',
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff'
  },
  userName: { fontSize: 24, fontWeight: '800', color: '#1c1c1e' },
  userEmail: { fontSize: 14, color: '#8e8e93', marginTop: 4 },

  // Info Card
  infoCard: { 
    backgroundColor: '#fff', 
    marginHorizontal: 20, 
    borderRadius: 24, 
    padding: 20, 
    marginTop: 25,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 10,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  cardTitle: { fontSize: 13, fontWeight: '800', color: '#8e8e93', letterSpacing: 1 },
  editLink: { color: '#007AFF', fontWeight: 'bold', fontSize: 14 },
  
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  iconCircle: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#F2F2F7', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  infoTextContainer: { flex: 1 },
  infoLabel: { fontSize: 11, fontWeight: 'bold', color: '#8e8e93', textTransform: 'uppercase', marginBottom: 2 },
  infoValue: { fontSize: 16, fontWeight: '600', color: '#1c1c1e' },

  // Logout
  logoutRow: { flexDirection: 'row', alignItems: 'center' },
  logoutText: { flex: 1, fontSize: 16, fontWeight: '700', color: '#FF3B30' },
  versionText: { textAlign: 'center', color: '#c7c7cc', fontSize: 12, marginTop: 30 },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  modalContent: { 
    backgroundColor: '#fff', 
    borderTopLeftRadius: 35, 
    borderTopRightRadius: 35, 
    paddingHorizontal: 25, 
    paddingTop: 20, 
    height: '85%',
    width: width
  },
  modalTopHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 30 },
  modalTitle: { fontSize: 22, fontWeight: '800', color: '#1c1c1e' },
  inputGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: 'bold', color: '#1c1c1e', marginBottom: 8, marginLeft: 4 },
  input: { 
    backgroundColor: '#F2F2F7', 
    borderRadius: 16, 
    padding: 16, 
    fontSize: 16, 
    color: '#1c1c1e',
    borderWidth: 1,
    borderColor: '#E5E5EA'
  },
  btnSave: { 
    backgroundColor: '#007AFF', 
    padding: 18, 
    borderRadius: 18, 
    alignItems: 'center', 
    marginTop: 10,
    shadowColor: '#007AFF',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5
  },
  btnSaveText: { color: '#fff', fontWeight: 'bold', fontSize: 17 },

avatarImage: {
  width: 80,
  height: 80,
  borderRadius: 40,
},

avatarPlaceholder: {
  width: 80,
  height: 80,
  borderRadius: 40,
  borderWidth: 1,
  borderColor: '#ccc',
  justifyContent: 'center',
  alignItems: 'center',
},

imagePicker: {
  alignItems: 'center',
  marginVertical: 10,
},


});