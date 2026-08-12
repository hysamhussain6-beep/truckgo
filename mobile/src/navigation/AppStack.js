import { createNativeStackNavigator } from '@react-navigation/native-stack';
import MainTabs from './MainTabs';
import NewBookingScreen from '../screens/NewBookingScreen';
import BookingDetailScreen from '../screens/BookingDetailScreen';
import ServerSettingsScreen from '../screens/ServerSettingsScreen';
import { colors } from '../theme';

const Stack = createNativeStackNavigator();

export default function AppStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerTintColor: colors.ink900,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
      <Stack.Screen name="NewBooking" component={NewBookingScreen} options={{ title: 'Book a move' }} />
      <Stack.Screen name="BookingDetail" component={BookingDetailScreen} options={{ title: 'Booking' }} />
      <Stack.Screen name="ServerSettings" component={ServerSettingsScreen} options={{ title: 'Server settings' }} />
    </Stack.Navigator>
  );
}
