import {
  AssetField,
  MediaType,
  Query,
  usePermissions,
} from 'expo-media-library';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Button, Linking, Text, View } from 'react-native';

export default function Gallery() {
  const [, requestPermission] = usePermissions({
    granularPermissions: ['photo', 'video'],
  });

  const [mediaStatus, setMediaStatus] = useState<'granted' | 'denied' | null>(
    null,
  );

  useFocusEffect(
    useCallback(() => {
      const allowMediaFiles = async () => {
        const response = await requestPermission();

        if (response.status === 'denied') {
          setMediaStatus('denied');
        } else if (response.status === 'granted') {
          setMediaStatus('granted');
        }
      };

      const getQuery = async () => {
        const [images, videos] = await Promise.all([
          new Query()
            .eq(AssetField.MEDIA_TYPE, MediaType.IMAGE)
            .limit(10)
            .exe(),

          new Query()
            .eq(AssetField.MEDIA_TYPE, MediaType.VIDEO)
            .limit(10)
            .exe(),
        ]);

        const assets = await Promise.all(
          [...images, ...videos].map(async (media) => {
            const uri = await media.getUri();
            const creationTime = await media.getCreationTime();

            return {
              uri,
              creationTime: creationTime ?? 0,
            };
          }),
        );

        const sortAsset = assets.sort().map((media) => media.uri);

        console.log(assets);
      };

      getQuery();
      allowMediaFiles();
    }, [requestPermission]),
  );

  return (
    <View className='flex-1 bg-black'>
      {mediaStatus === 'denied' && (
        <View className='flex-col items-center absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 p-4'>
          <Text className='text-white text-xl text-center p-6'>
            We need access to your photos and videos to save the pictures and
            recordings you capture. Please allow media access to continue.
          </Text>
          <Button
            title='Allow Access'
            onPress={async () => {
              await Linking.openSettings();
            }}
          ></Button>
        </View>
      )}
    </View>
  );
}
