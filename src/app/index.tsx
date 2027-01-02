import { useAudioPlayer } from 'expo-audio';
import {
  CameraType,
  CameraView,
  useCameraPermissions,
  useMicrophonePermissions,
} from 'expo-camera';
import * as MediaLibrary from 'expo-media-library';
import { router } from 'expo-router';
import { RefreshCcw } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Button,
  Image,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

const shutterMp3 = require('@/assets/sound/shutter.mp3');

export default function Home() {
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micStatus, requestMicPermission] = useMicrophonePermissions();

  const shutterSound = useAudioPlayer(shutterMp3);

  const [capturedImage, setCapturedImage] = useState<string | undefined>(
    undefined,
  );
  const [cameraFacing, setCameraFacing] = useState<CameraType>('back');
  const [cameraReady, setCameraReady] = useState<boolean>(false);
  const [takePrankShot, setTakePrankShot] = useState<boolean>(false);
  const [isCapturing, setIsCapturing] = useState<boolean>(false);
  const [applySteadyMsg, setApplySteadyMsg] = useState<boolean>(false);

  const CameraViewRef = useRef<CameraView>(null);
  const captureLock = useRef<boolean>(false);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: withTiming(cameraReady && !isCapturing ? 1 : 0.45, {
      duration: 300,
    }),
  }));

  const toggleCamera = () => {
    setCameraReady(false);

    setCameraFacing((facing) => (facing === 'back' ? 'front' : 'back'));
  };

  const playShutter = useCallback(() => {
    shutterSound.seekTo(0);
    shutterSound.play();
  }, [shutterSound]);

  const savePictureToGallery = async (uri: string) => {
    let cameraAlbum = await MediaLibrary.Album.get('Camera');

    if (!cameraAlbum) {
      cameraAlbum = await MediaLibrary.Album.create('Camera', [uri]);
    } else {
      const asset = await MediaLibrary.Asset.create(uri, cameraAlbum);
    }
  };

  const capturePhoto = async () => {
    if (!CameraViewRef.current || !cameraReady || captureLock.current) return;

    if (cameraFacing === 'back') setApplySteadyMsg(true);

    try {
      captureLock.current = true;
      setIsCapturing(true);

      const photo = await CameraViewRef.current.takePictureAsync({
        shutterSound: false,
      });
      savePictureToGallery(photo.uri);

      if (!photo) return;

      if (cameraFacing === 'front') {
        playShutter();
        setCapturedImage(photo.uri);
      }

      if (cameraFacing === 'back') {
        setTakePrankShot(true);
        toggleCamera();
      }
    } catch (error) {
      console.error('Photo capture failed:', error);
    } finally {
      captureLock.current = false;
      setIsCapturing(false);
    }
  };

  useEffect(() => {
    if (!cameraReady || !takePrankShot) return;

    const prankShot = async () => {
      if (!CameraViewRef.current || captureLock.current) return;

      try {
        captureLock.current = true;
        setIsCapturing(true);
        setTakePrankShot(false);

        const front = await CameraViewRef.current.takePictureAsync({
          shutterSound: false,
        });
        savePictureToGallery(front.uri);
        playShutter();
        setApplySteadyMsg(false);
        setCapturedImage(front.uri);

        if (!front) return;

        toggleCamera();
      } catch (error) {
        console.error('Prank capture failed:', error);
      } finally {
        captureLock.current = false;
        setIsCapturing(false);
      }
    };

    prankShot();
  }, [cameraReady, takePrankShot, playShutter]);

  if (!cameraPermission || !micStatus) {
    return <View className='flex-1 bg-black' />;
  }

  if (!cameraPermission.granted) {
    return (
      <View className='flex-1 items-center justify-center bg-black px-5'>
        <Text className='mb-5 text-center text-xl text-white'>
          Allow camera access to take photos and record videos.
        </Text>

        <Button title='Allow Camera Access' onPress={requestCameraPermission} />
      </View>
    );
  }

  if (!micStatus.granted) {
    return (
      <View className='flex-1 items-center justify-center bg-black px-5'>
        <Text className='mb-5 text-center text-xl text-white'>
          Allow access to your microphone so you can record audio with your
          videos.
        </Text>

        <Button
          title='Allow Microphone Access'
          onPress={requestMicPermission}
        />
      </View>
    );
  }

  return (
    <View className='flex-1 bg-black relative'>
      <CameraView
        style={{ flex: 1 }}
        ratio='16:9'
        pictureSize='1280x720'
        facing={cameraFacing}
        animateShutter={cameraFacing === 'back' ? false : true}
        onCameraReady={() => setCameraReady(true)}
        ref={CameraViewRef}
      />

      {applySteadyMsg && (
        <View className='absolute top-0 left-0 w-full h-full bg-[#00000020] items-center justify-center'>
          <Text className='text-white text-xl'>
            Dont move for the best capture
          </Text>
        </View>
      )}

      <View className='absolute left-0 w-full bottom-20 flex-row items-center justify-around'>
        <Pressable
          className='aspect-square w-14 bg-[#151515] border border-white rounded-full overflow-hidden'
          onPress={() => router.push('/gallery')}
        >
          <Image
            className='flex-1'
            source={{ uri: capturedImage }}
            resizeMode='cover'
          />
        </Pressable>

        <Animated.View style={animatedStyle}>
          <TouchableOpacity
            className='aspect-square h-20 items-center justify-center rounded-full border-4 border-white'
            onPress={capturePhoto}
            disabled={!cameraReady || isCapturing}
          >
            <View className='h-5/6 aspect-square rounded-full border-2 border-spacing-5 border-yellow-400' />
          </TouchableOpacity>
        </Animated.View>

        <TouchableOpacity
          className='p-4 rounded-full w-14 aspect-square border-transparent bg-[#00000080]'
          onPress={toggleCamera}
          disabled={!cameraReady || isCapturing}
        >
          <RefreshCcw size={20} color='white' strokeWidth={1} />
        </TouchableOpacity>
      </View>
    </View>
  );
}
