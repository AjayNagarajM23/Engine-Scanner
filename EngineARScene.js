import React, { useState, useEffect } from 'react';
import {
  ViroARScene,
  ViroARImageMarker,
  ViroARTrackingTargets,
  ViroBox,
} from '@viro-community/react-viro';

export default function EngineARScene(props) {
  // Extract props passed via viroAppProps in App.js
  const { mode, referenceImageUri, onTrackingUpdate } = props.sceneNavigator.viroAppProps;
  
  const [targetsRegistered, setTargetsRegistered] = useState(false);

  // This effect runs whenever a new reference URI is passed
  useEffect(() => {
    if (mode === 'SCAN' && referenceImageUri) {
      console.log("Registering dynamic target:", referenceImageUri);
      
      // Dynamically create the target using the saved file URI
      ViroARTrackingTargets.createTargets({
        "dynamicEngineTarget": {
          source: { uri: referenceImageUri },
          orientation: "Up",
          physicalWidth: 0.5, // ESTIMATE: 0.5 meters wide
        },
      });
      
      setTargetsRegistered(true);
    } else {
      setTargetsRegistered(false);
    }
  }, [mode, referenceImageUri]);

  const _onAnchorUpdated = (anchor) => {
    if (mode !== 'SCAN') return;

    // Calculate distance logic
    const x = anchor.position[0];
    const y = anchor.position[1];
    const z = anchor.position[2];
    const distance = Math.sqrt(x*x + y*y + z*z);

    if (onTrackingUpdate) {
      onTrackingUpdate('TRACKING', distance);
    }
  };

  return (
    <ViroARScene>
      {/* 
        Only render the ImageMarker if we are in SCAN mode 
        and the target has been successfully registered.
      */}
      {mode === 'SCAN' && targetsRegistered && (
        <ViroARImageMarker 
          target={"dynamicEngineTarget"} 
          onAnchorFound={() => onTrackingUpdate && onTrackingUpdate('TRACKING', 1.0)} 
          onAnchorUpdated={_onAnchorUpdated}
        >
          {/* Debug cube to show detection */}
          <ViroBox position={[0, 0, 0]} scale={[0.05, 0.05, 0.05]} materials={["grid"]} />
        </ViroARImageMarker>
      )}
    </ViroARScene>
  );
}