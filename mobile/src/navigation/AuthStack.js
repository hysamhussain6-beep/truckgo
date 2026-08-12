import { createNativeStackNavigator } from '@react-navigation/native-stack';
import WelcomeScreen from '../screens/WelcomeScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupCustomerScreen from '../screens/SignupCustomerScreen';
import SignupDriverScreen from '../screens/SignupDriverScreen';
import ServerSettingsScreen from '../screens/ServerSettingsScreen';
import { useServerConfig } from '../context/ServerConfigContext';

const Stack = createNativeStackNavigator();

export default function AuthStack() {
  const { serverUrl } = useServerConfig();

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={serverUrl ? 'Welcome' : 'ServerSettings'}>
      <Stack.Screen name="Welcome" component={WelcomeScreen} />
      <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: true, title: '' }} />
      <Stack.Screen
        name="SignupCustomer"
        component={SignupCustomerScreen}
        options={{ headerShown: true, title: '' }}
      />
      <Stack.Screen name="SignupDriver" component={SignupDriverScreen} options={{ headerShown: true, title: '' }} />
      <Stack.Screen
        name="ServerSettings"
        component={ServerSettingsScreen}
        options={{ headerShown: true, title: 'Server settings' }}
      />
    </Stack.Navigator>
  );
}
