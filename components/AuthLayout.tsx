import React from 'react';
import { ImageBackground, StyleSheet, View } from 'react-native';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
   <ImageBackground
      source={require('../assets/images/logovoyya.png')}
      style={styles.background}
    >
      <View style={styles.container}>
        {children}
      </View>
    </ImageBackground>

  );
}

const styles = StyleSheet.create({
  background: { flex: 1, resizeMode: 'cover', justifyContent: 'center' },
  container: { padding: 20, backgroundColor: 'rgba(0,0,0,0.6)', marginHorizontal: 20, borderRadius: 10 },
});

