import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AuthLayout from '../components/AuthLayout';
import { API_URL } from '../config';

export default function HomeScreen() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [forgotVisible, setForgotVisible] = useState(false);
  const [registerVisible, setRegisterVisible] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Estados para registro
  const [name, setName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const [forgotLoading, setForgotLoading] = useState(false);

  const router = useRouter();

  const handleLogin = async () => {
    try {
      const response = await axios.post(`${API_URL}/login`, { email, password });
      if (response.data.token) {
        setIsLoggedIn(true);
        await AsyncStorage.setItem('user', JSON.stringify(response.data.user));
        await AsyncStorage.setItem('userToken', response.data.token);
        router.replace('/(tabs)/dashboard');
        setForgotVisible(false);
        setForgotEmail('');
      }
    } catch (e) {
      Alert.alert('Error', 'Credenciales incorrectas o fallo en el servidor');
    }
  };

  const handleForgotPassword = async () => {
        try {
        setForgotLoading(true);
        await axios.post(`${API_URL}/forgot-password`, { email: forgotEmail });
        Alert.alert('Éxito', 'Se ha enviado un correo para recuperar tu contraseña');
        setForgotVisible(false);
        setForgotEmail('');
      } catch (e) {
        Alert.alert('Error', 'No se pudo enviar el correo');
      } finally {
        setForgotLoading(false);
      }

  };

  const handleRegister = async () => {
    if (!name || !regEmail || !regPassword) {
      Alert.alert('Error', 'Por favor llena todos los campos');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          name,
          email: regEmail,
          password: regPassword,
          password_confirmation: regPassword,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        Alert.alert('¡Éxito!', 'Usuario registrado correctamente');
        setRegisterVisible(false);
        setName('');
        setRegEmail('');
        setRegPassword('');
      } else {
        Alert.alert('Error', data.message || 'Error al registrar');
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo conectar con el servidor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <Text style={styles.title}>Iniciar Sesión</Text>
      <TextInput
        style={styles.input}
        placeholder="Correo electrónico"
        placeholderTextColor="#ccc"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Contraseña"
        placeholderTextColor="#ccc"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Ingresar</Text>
      </TouchableOpacity>

      {/* Link de registro */}
      <TouchableOpacity onPress={() => setRegisterVisible(true)}>
        <Text style={styles.link}>¿No tienes cuenta? Regístrate</Text>
      </TouchableOpacity>

      {/* Link de olvidé contraseña */}
      <TouchableOpacity onPress={() => setForgotVisible(true)}>
        <Text style={styles.link}>Olvidé mi contraseña</Text>
      </TouchableOpacity>

      {/* Modal para recuperar contraseña */}
      <Modal visible={forgotVisible} transparent animationType="slide" onRequestClose={() => setForgotVisible(false)}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Recuperar contraseña</Text>
            <TextInput
              style={styles.input}
              placeholder="Correo electrónico"
              placeholderTextColor="#ccc"
              value={forgotEmail}
              onChangeText={setForgotEmail}
            />
            <TouchableOpacity 
              style={[styles.button, forgotLoading && { opacity: 0.7 }]} 
              onPress={handleForgotPassword} 
              disabled={forgotLoading}
            >
              <Text style={styles.buttonText}>
                {forgotLoading ? 'Enviando...' : 'Enviar'}
              </Text>
            </TouchableOpacity>

          </View>
        </View>
      </Modal>

      {/* Modal para registro */}
      <Modal visible={registerVisible} transparent animationType="slide" onRequestClose={() => setRegisterVisible(false)}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Crear Cuenta</Text>
            <TextInput
              style={styles.input}
              placeholder="Nombre de Usuario"
              placeholderTextColor="#ccc"
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={styles.input}
              placeholder="Correo electrónico"
              placeholderTextColor="#ccc"
              keyboardType="email-address"
              autoCapitalize="none"
              value={regEmail}
              onChangeText={setRegEmail}
            />
            <TextInput
              style={styles.input}
              placeholder="Contraseña"
              placeholderTextColor="#ccc"
              secureTextEntry
              value={regPassword}
              onChangeText={setRegPassword}
            />
            <TouchableOpacity style={[styles.button, loading && { opacity: 0.7 }]} onPress={handleRegister} disabled={loading}>
              <Text style={styles.buttonText}>{loading ? 'Registrando...' : 'Registrarse'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setRegisterVisible(false)}>
              <Text style={styles.link}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  title: { color: '#fff', fontSize: 26, fontWeight: 'bold', marginBottom: 20, textAlign: 'center' },
  input: { backgroundColor: '#fff', marginBottom: 15, padding: 12, borderRadius: 8, color: '#000' },
  button: { backgroundColor: '#007AFF', padding: 14, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  link: { color: '#fff', textAlign: 'center', marginTop: 15, textDecorationLine: 'underline' },
  modalBackground: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center' },
  modalContainer: { backgroundColor: '#fff', padding: 20, borderRadius: 10, width: '80%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
});