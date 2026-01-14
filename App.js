import React, { useState, useRef } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image } from 'react-native';
import { ViroARSceneNavigator } from '@viro-community/react-viro';
import EngineARScene from './EngineARScene';
import RNFS from 'react-native-fs'; // To handle file paths

export default function App() {
  const [mode, setMode] = useState('REGISTER'); // 'REGISTER' or 'SCAN'
  const [referenceImageUri, setReferenceImageUri] = useState(null);
  const [instruction, setInstruction] = useState("Align camera and Take Photo");
  const [borderColor, setBorderColor] = useState('white');

  // Ref to the AR Scene to trigger screenshot
  const arNavigatorRef = useRef(null);

  // 1. Capture the Reference (Registration Phase)
  const takeReferencePhoto = async () => {
    if (arNavigatorRef.current) {
      try {
        // Take a screenshot of the current view
        const result = await arNavigatorRef.current.takeScreenshot("ref_engine", true);
        
        // Viro returns a file URI. We store this.
        // On Android, result.url is usually file:///data/user/0/...
        const sourceUri = "file://" + result.url;
        
        console.log("Reference saved at:", sourceUri);
        setReferenceImageUri(sourceUri);
        
        // Switch to Scanning Mode
        setMode('SCAN');
        setInstruction("Now, try to align with the ghost image.");
      } catch (error) {
        console.error("Screenshot failed", error);
      }
    }
  };

  // 2. Reset to take a new angle
  const resetRegistration = () => {
    setMode('REGISTER');
    setReferenceImageUri(null);
    setInstruction("Align camera and Take Photo");
    setBorderColor('white');
  };

  // 3. Callback from AR Scene (Scanning Phase)
  const onTrackingUpdate = (status, distance) => {
    if (mode === 'REGISTER') return; // Ignore tracking during registration

    if (status === 'SEARCHING') {
      setInstruction("Searching for registered engine...");
      setBorderColor('white');
    } else if (distance < 0.8) {
      setInstruction("Too Close!");
      setBorderColor('red');
    } else if (distance > 1.2) {
      setInstruction("Too Far!");
      setBorderColor('red');
    } else {
      setInstruction("Perfect! Hold Still.");
      setBorderColor('#00FF00');
    }
  };

  return (
    <View style={styles.container}>
      {/* 
         We pass 'mode' and 'referenceImageUri' to the AR Scene 
         so it knows whether to just show camera or search for targets.
      */}
      <ViroARSceneNavigator
        ref={arNavigatorRef}
        autofocus={true}
        initialScene={{
          scene: EngineARScene,
        }}
        viroAppProps={{
          mode: mode,
          referenceImageUri: referenceImageUri,
          onTrackingUpdate: onTrackingUpdate
        }}
        style={styles.arView}
      />

      {/* GHOST OVERLAY (Only in SCAN mode) */}
      {mode === 'SCAN' && referenceImageUri && (
        <View style={styles.overlayContainer} pointerEvents="none">
          {/* We use the captured photo as the ghost overlay! */}
          <Image 
            source={{ uri: referenceImageUri }} 
            style={[styles.ghostImage, { tintColor: borderColor }]} 
            resizeMode="contain"
          />
        </View>
      )}

      {/* HUD CONTROLS */}
      <View style={styles.hud}>
        <Text style={[styles.text, { color: mode === 'SCAN' ? borderColor : 'white' }]}>
          {instruction}
        </Text>
        
        {mode === 'REGISTER' ? (
          <TouchableOpacity style={styles.captureBtn} onPress={takeReferencePhoto}>
            <Text style={styles.btnText}>REGISTER ANGLE</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.resetBtn} onPress={resetRegistration}>
            <Text style={styles.btnText}>RE-TAKE REFERENCE</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "black" },
  arView: { flex: 1 },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ghostImage: {
    width: "100%", // Full screen or adjusted to match aspect ratio
    height: "100%",
    opacity: 0.4, // Semi-transparent
  },
  hud: {
    position: 'absolute',
    bottom: 30,
    width: '100%',
    alignItems: 'center',
    padding: 20,
  },
  text: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 10,
    borderRadius: 8
  },
  captureBtn: {
    backgroundColor: '#2196F3', // Blue for register
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 30,
  },
  resetBtn: {
    backgroundColor: '#FF5722', // Orange for reset
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 30,
  },
  btnText: { color: 'white', fontWeight: 'bold' }
});