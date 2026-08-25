import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DateTimePicker from '@react-native-community/datetimepicker';
import axios from 'axios';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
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
import { API_URL } from '../../config';


const { width } = Dimensions.get('window');

export default function AppUnified() {
  const router = useRouter();

  // --- ESTADOS ---
  const [movings, setMovings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Registro
  const [registerModalVisible, setRegisterModalVisible] = useState(false);
  const [origen, setOrigen] = useState('');
  const [destino, setDestino] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Detalle
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedMoving, setSelectedMoving] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);

  const [chatModalVisible, setChatModalVisible] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState('');

  const getInitials = (name?: string, lastname?: string) => {
  const n = name?.charAt(0)?.toUpperCase() || '';
  const l = lastname?.charAt(0)?.toUpperCase() || '';
  return n + l || '?';
};

  const resetForm = () => {
  setOrigen('');
  setDestino('');
  setFecha('');
  setHora('');
  setDescripcion('');
};

  // --- LÓGICA ---
  const fetchMovings = async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      const response = await axios.get(`${API_URL}/movings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMovings(response.data);
    } catch (error: any) {
      if (error.response?.status === 401) router.replace('/');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };


  const fetchMessages = async (movingId) => {
    try {
      const token = await AsyncStorage.getItem('userToken');

      const res = await axios.get(`${API_URL}/movings/${movingId}/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setMessages(res.data);
    } catch (error) {
      console.error(error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim()) return;

    try {
      const token = await AsyncStorage.getItem('userToken');

      await axios.post(`${API_URL}/messages`, {
        moving_id: selectedMoving.id,
        message: newMessage,
        sender_type: "user"
      }, {
        headers: { Authorization: `Bearer ${token}` },
      });

      setNewMessage('');
      fetchMessages(selectedMoving.id);
    } catch (error) {
      console.error(error);
    }
};


  useFocusEffect(useCallback(() => { 
    fetchMovings(); 
    
  
  }, []));

  const handleRegister = async () => {
    if (!origen || !destino || !fecha || !hora || !descripcion) {
      Alert.alert('Atención', 'Por favor completa los campos obligatorios');
      return;
    }
    setFormLoading(true);
    try {
      const token = await AsyncStorage.getItem('userToken');
      await axios.post(`${API_URL}/register-moving`, 
        { origen, destino, fecha, hora, descripcion }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setOrigen(''); setDestino(''); setFecha(''); setHora(''); setDescripcion('');
      setRegisterModalVisible(false);
      fetchMovings();
      Alert.alert('¡Listo!', 'Mudanza registrada correctamente');
    } catch (e) {
      Alert.alert('Error', 'No se pudo procesar el registro');
    } finally {
      setFormLoading(false);
    }
  };

  // const openDetail = (moving) => {
  const handleEdit = (moving) => {
  setSelectedMoving(moving);
  setOrigen(moving.origin_address || '');
  setDestino(moving.destination_address || '');
  setDescripcion(moving.description || '');
  setEditMode(true);
};


const handleUpdateMoving = async () => {
  try {
    setFormLoading(true);
    const token = await AsyncStorage.getItem('userToken');

    const response = await fetch(`${API_URL}/movings/${selectedMoving.id}`, {
      method: 'PUT', // usamos POST con _method=PUT
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        origin_address: origen,
        destination_address: destino,
        description: descripcion
      }),
    });

    const data = await response.json();

    if (response.ok) {
      setSelectedMoving(data.moving);
      setEditMode(false);
      alert('Mudanza actualizada correctamente');
    } else {
      alert(data.error || 'Error al actualizar');
    }
  } catch (error) {
    console.error(error);
    alert('Error de conexión con el servidor');
  } finally {
    setFormLoading(false);
  }
};


  // --- HELPERS ---
  const statusLabels: Record<string, string> = {
    all: 'Todos', pending: 'Pendiente', route: 'En curso', delivered: 'Entregado', cancelled: 'Cancelado'
  };

  const statusColors: Record<string, string> = {
    all: '#007AFF', pending: '#FF9500', route: '#5856D6', delivered: '#34C759', cancelled: '#FF3B30'
  };

  const getStatusIcon = (status: string, size = 20, color?: string) => {
    const icons: any = {
      all: 'grid-outline', pending: 'time-outline', route: 'bicycle-outline',
      delivered: 'checkmark-done-circle-outline', cancelled: 'close-circle-outline'
    };
    return <Ionicons name={icons[status] || 'help-outline'} size={size} color={color || statusColors[status]} />;
  };

  const filteredMovings = selectedStatus === 'all' ? movings : movings.filter(item => item.status === selectedStatus);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* SECCIÓN DE RESUMEN (STATS) */}
      <View style={styles.headerContainer}>
        <Text style={styles.welcomeText}>Mis Mudanzas</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{movings.length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={[styles.statItem, { borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#eee' }]}>
            <Text style={[styles.statNumber, { color: '#FF9500' }]}>
              {movings.filter(m => m.status === 'pending').length}
            </Text>
            <Text style={styles.statLabel}>Pendientes</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: '#34C759' }]}>
              {movings.filter(m => m.status === 'delivered').length}
            </Text>
            <Text style={styles.statLabel}>Finalizadas</Text>
          </View>
        </View>
      </View>

      {/* FILTROS MEJORADOS */}
      <View style={styles.filtersWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterContainer}>
          {Object.keys(statusLabels).map((status) => (
            <TouchableOpacity
              key={status}
              activeOpacity={0.8}
              style={[
                styles.statusBox, 
                selectedStatus === status && { backgroundColor: statusColors[status], borderColor: statusColors[status] }
              ]}
              onPress={() => setSelectedStatus(status)}
            >
              {getStatusIcon(status, 18, selectedStatus === status ? '#fff' : statusColors[status])}
              <Text style={[styles.statusBoxText, selectedStatus === status && { color: '#fff' }]}>
                {statusLabels[status]}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* LISTADO */}
      <FlatList
        data={filteredMovings}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => {setRefreshing(true); fetchMovings();}} colors={['#007AFF']} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={60} color="#ccc" />
            <Text style={styles.emptyText}>No hay registros para mostrar</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.card} 
            activeOpacity={0.9}
            onPress={() => { setSelectedMoving(item); setDetailModalVisible(true); setDetailModalVisible(true); }}
          >
            <View style={styles.cardHeader}>
              <View style={[styles.indicator, { backgroundColor: statusColors[item.status] }]} />
              <Text style={styles.cardId}>ORDEN #{item.id}</Text>
              <Ionicons name="chevron-forward-outline" size={16} color="#bbb" />
            </View>
            
            <View style={styles.addressRow}>
                <Ionicons name="location-sharp" size={18} color="#FF3B30" />
                <Text style={styles.addressText} numberOfLines={1}>{item.origin_address}</Text>
            </View>
            <View style={[styles.addressRow, { marginTop: 8 }]}>
                <Ionicons name="flag-sharp" size={18} color="#34C759" />
                <Text style={styles.addressText} numberOfLines={1}>{item.destination_address}</Text>
            </View>

            <View style={styles.cardFooter}>
               <Text style={styles.dateText}>
                 <Ionicons name="calendar-outline" size={14} /> {item.request_date}
               </Text>
               <View style={[styles.statusTag, { backgroundColor: statusColors[item.status] + '15' }]}>
                  <Text style={[styles.statusTagText, { color: statusColors[item.status] }]}>
                    {statusLabels[item.status].toUpperCase()}
                  </Text>
               </View>
            </View>
          </TouchableOpacity>
        )}
      />

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => { resetForm(); setRegisterModalVisible(true); }}>
        <Ionicons name="add-outline" size={32} color="#fff" />
      </TouchableOpacity>


        {/* MODAL CHAT */}
      <Modal visible={chatModalVisible} animationType="slide">
        <View style={{ flex: 1, padding: 15 }}>

          <Text style={styles.modalTitle}>Chat de la mudanza</Text>

          <FlatList
            data={messages}
            keyExtractor={(item) => item.id.toString()}
            renderItem={({ item }) => (
              <View style={[
                styles.messageBubble,
                item.sender_type === 'user'
                  ? styles.myMessage
                  : styles.otherMessage
              ]}>
                <Text style={styles.messageText}>{item.message}</Text>
              </View>
            )}
          />

          <View style={{ flexDirection: 'row', marginTop: 10 }}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              value={newMessage}
              onChangeText={setNewMessage}
              placeholder="Escribí un mensaje..."
            />
            <TouchableOpacity onPress={sendMessage}>
              <Ionicons name="send" size={28} color="#007AFF" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity onPress={() => setChatModalVisible(false)}>
            <Text style={{ textAlign: 'center', marginTop: 10 }}>Cerrar</Text>
          </TouchableOpacity>

        </View>
      </Modal>

      {/* MODAL DETALLE (Simplificado y Moderno) */}
      <Modal visible={detailModalVisible} animationType="slide" transparent={true}>
  <View style={styles.overlayCenter}>
    <View style={styles.detailCard}>
      <View style={styles.modalHeader}>
        <Text style={styles.modalTitle}>´{editMode ? 'EDITAR MUDANZA' : 'DETALLES'}
        </Text>


        {/* Botón CHAT solo en modo detalles */}
  {!editMode && (
    <TouchableOpacity 
      style={styles.btnSubmit}
      onPress={() => {
        setChatModalVisible(true);
        fetchMessages(selectedMoving.id);
      }}
    >
      <Text style={styles.btnSubmitText}>Chat</Text>
    </TouchableOpacity>
  )}
  
       <TouchableOpacity onPress={() => {
          setDetailModalVisible(false);
          setEditMode(false);
        }}>
          <Ionicons name="close-circle" size={32} color="#ddd" />
        </TouchableOpacity>
        
   

        
        
   </View>

      {editMode ? (
        <ScrollView>
          <TextInput
            style={styles.input}
            value={origen}
            onChangeText={setOrigen}
            placeholder="Punto de recogida"
          />
          <TextInput
            style={styles.input}
            value={destino}
            onChangeText={setDestino}
            placeholder="Punto de entrega"
          />
          <TextInput
            style={styles.input}
            value={descripcion}
            onChangeText={setDescripcion}
            placeholder="Notas del cliente"
            multiline
          />

 
          {/* Guardar */}
          <TouchableOpacity style={styles.btnSubmit} onPress={handleUpdateMoving}>
            <Text style={styles.btnSubmitText}>
              {formLoading ? 'Guardando...' : 'Guardar cambios'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <ScrollView>
       
            <View style={styles.infoCard}>
              
              <Text style={styles.modalTitle}>MUDANZA</Text>
              <Text style={styles.detailLabel}>PUNTO DE RECOGIDA</Text>
              <Text style={styles.detailValue}>{selectedMoving?.origin_address}</Text>

              <Text style={styles.detailLabel}>PUNTO DE ENTREGA</Text>
              <Text style={styles.detailValue}>{selectedMoving?.destination_address}</Text>

              <Text style={styles.detailLabel}>FECHA</Text>
              <Text style={styles.detailValue}>{selectedMoving?.service_date}</Text>

              <Text style={styles.detailLabel}>NOTAS DEL CLIENTE</Text>
              <Text style={styles.detailValue}>{selectedMoving?.description || 'Sin notas.'}</Text>

            </View>

            <View style={styles.infoCard}>
            
              <Text style={styles.modalTitle}>COSTO TOTAL</Text>
              <Text style={styles.detailValue}>
              {selectedMoving?.total_cost 
                ? `$${selectedMoving.total_cost}` 
                : 'Aún no calculado'}
            </Text>
            
            </View>
                

          {/* TARJETA DE INFORMACIÓN */}
<View style={styles.infoCard}>
  <Text style={styles.modalTitle}>CONDUCTOR ASIGNADO</Text>

  {selectedMoving?.assignment_driver === 0 ? (
    <Text style={styles.detailValue}>
      Aún no hay conductor asignado
    </Text>

  ) : Array.isArray(selectedMoving?.drivers) && selectedMoving.drivers.length > 0 ? (
    <View style={{ marginTop: 15 }}>
      <Text style={styles.detailValue}>
        {selectedMoving.drivers[0]?.name} {selectedMoving.drivers[0]?.lastname}
      </Text>

      <Text style={styles.detailValue}>
        Dirección: {selectedMoving.drivers[0]?.address || 'No disponible'}
      </Text>

      <Text style={styles.detailValue}>
        Teléfono: {selectedMoving.drivers[0]?.phone || 'No disponible'}
      </Text>

      {selectedMoving.drivers[0]?.profile_image ? (
        <Image
          source={{ uri: selectedMoving.drivers[0].profile_image }}
          style={{ width: 80, height: 80, borderRadius: 40, marginTop: 10 }}
        />
      ) : null}
    </View>

  ) : (
    <Text style={styles.detailValue}>
      Información de conductor no disponible
    </Text>
  )}
</View>

          {/* Botón para pasar a modo edición */}
          {selectedMoving?.status === 'pending' && (
          <TouchableOpacity style={styles.btnSubmit} onPress={() => handleEdit(selectedMoving)}>
            <Text style={styles.btnSubmitText}>Editar</Text>
          </TouchableOpacity>
          )}
        </ScrollView>
      )}
    </View>

  </View>
</Modal>

      {/* MODAL REGISTRO (Ya lo tienes bien, solo ajusté estilos menores) */}
      <Modal visible={registerModalVisible} animationType="slide" transparent={true}>
        <View style={styles.overlayBottom}>
          <View style={styles.formCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Nueva Solicitud</Text>
              <TouchableOpacity onPress={() => { setRegisterModalVisible(false); resetForm(); }}>
                <Ionicons name="close-outline" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.label}>Dirección de Origen</Text>
              <TextInput style={styles.input} value={origen} onChangeText={setOrigen} placeholder="Calle, número, ciudad..." />
              <Text style={styles.label}>Dirección de Destino</Text>
              <TextInput style={styles.input} value={destino} onChangeText={setDestino} placeholder="¿A dónde enviamos?" />
              <View style={styles.row}>
                <View style={{flex: 1, marginRight: 10}}>
                  <Text style={styles.label}>Fecha</Text>
                  <TouchableOpacity style={styles.input} onPress={() => setShowDatePicker(true)}>
                    <Text style={{color: fecha ? '#000' : '#aaa'}}>{fecha || 'Seleccionar'}</Text>
                  </TouchableOpacity>
                </View>
                <View style={{flex: 1}}>
                  <Text style={styles.label}>Hora</Text>
                  <TouchableOpacity style={styles.input} onPress={() => setShowTimePicker(true)}>
                    <Text style={{color: hora ? '#000' : '#aaa'}}>{hora || 'Seleccionar'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
              <Text style={styles.label}>Instrucciones Especiales</Text>
              <TextInput 
                style={[styles.input, {height: 80, textAlignVertical: 'top'}]} 
                value={descripcion} onChangeText={setDescripcion} 
                multiline placeholder="Ej: No hay ascensor, objetos frágiles..." 
              />
              <TouchableOpacity style={styles.btnSubmit} onPress={handleRegister} disabled={formLoading}>
                {formLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnSubmitText}>Confirmar Registro</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
        {showDatePicker && <DateTimePicker value={new Date()} mode="date" display="default" onChange={(e, d) => { setShowDatePicker(false); if(d) setFecha(d.toISOString().split('T')[0]); }} />}
        {showTimePicker && <DateTimePicker value={new Date()} mode="time" is24Hour={true} display="default" onChange={(e, d) => { setShowTimePicker(false); if(d) setHora(`${d.getHours()}:${d.getMinutes().toString().padStart(2,'0')}`); }} />}
      </Modal>
    </View>
  );
}


const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F2F7' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerContainer: { backgroundColor: '#fff', paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30, elevation: 2 },
  welcomeText: { fontSize: 28, fontWeight: '800', color: '#1c1c1e', marginBottom: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statItem: { flex: 1, alignItems: 'center' },
  statNumber: { fontSize: 20, fontWeight: 'bold', color: '#1c1c1e' },
  statLabel: { fontSize: 12, color: '#8e8e93', marginTop: 2 },
  filtersWrapper: { paddingVertical: 15 },
  filterContainer: { paddingHorizontal: 20 },
  statusBox: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 25, borderWidth: 1, borderColor: '#E5E5EA', marginRight: 10, backgroundColor: '#fff' },
  statusBoxText: { marginLeft: 6, fontWeight: '600', fontSize: 13, color: '#8e8e93' },
  card: { backgroundColor: '#fff', padding: 16, marginHorizontal: 20, borderRadius: 20, marginBottom: 15, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, elevation: 3 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  indicator: { width: 4, height: 16, borderRadius: 2, marginRight: 8 },
  cardId: { fontSize: 12, fontWeight: 'bold', color: '#8e8e93', flex: 1 },
  addressRow: { flexDirection: 'row', alignItems: 'center' },
  addressText: { fontSize: 15, color: '#1c1c1e', marginLeft: 8, fontWeight: '500', flex: 1 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#F2F2F7' },
  dateText: { fontSize: 13, color: '#8e8e93' },
  statusTag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusTagText: { fontSize: 10, fontWeight: '800' },
  emptyContainer: { alignItems: 'center', marginTop: 100 },
  emptyText: { marginTop: 10, color: '#8e8e93', fontSize: 16 },
  fab: { position: 'absolute', bottom: 30, right: 25, backgroundColor: '#007AFF', width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', elevation: 8, shadowColor: '#007AFF', shadowOpacity: 0.4, shadowRadius: 8 },
  overlayCenter: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  overlayBottom: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  detailCard: { backgroundColor: '#fff', borderRadius: 25, padding: 25, width: width * 0.85, maxHeight: '80%' },
  formCard: { backgroundColor: '#fff', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, height: '85%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#1c1c1e' },
  detailLabel: { fontSize: 11, fontWeight: 'bold', color: '#8e8e93', marginBottom: 5, letterSpacing: 0.5 },
  detailValueRow: { flexDirection: 'row', alignItems: 'center' },
  detailValue: { fontSize: 16, color: '#1c1c1e', fontWeight: '500' },
  descriptionBox: { backgroundColor: '#F2F2F7', padding: 12, borderRadius: 12 },
  btnCloseDetail: { backgroundColor: '#1c1c1e', padding: 16, borderRadius: 15, alignItems: 'center', marginTop: 20 },
  btnCloseText: { color: '#fff', fontWeight: 'bold' },
  label: { fontSize: 14, fontWeight: 'bold', color: '#444', marginBottom: 8 },
  input: { backgroundColor: '#F2F2F7', borderRadius: 12, padding: 15, marginBottom: 18, fontSize: 16 },
  row: { flexDirection: 'row' },
  btnSubmit: { backgroundColor: '#007AFF', padding: 18, borderRadius: 15, alignItems: 'center', marginTop: 10 },
  btnSubmitText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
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

  messageBubble: {
  padding: 10,
  borderRadius: 10,
  marginVertical: 5,
  maxWidth: '75%',
},

myMessage: {
  backgroundColor: '#007AFF',
  alignSelf: 'flex-end',
},

otherMessage: {
  backgroundColor: '#eee',
  alignSelf: 'flex-start',
},

messageText: {
  color: '#000',
},
});