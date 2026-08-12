import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useServerConfig } from '../context/ServerConfigContext';
import AuthStack from './AuthStack';
import AppStack from './AppStack';
import { colors } from '../theme';

export default function RootNavigator() {
  const { user, loading: authLoading } = useAuth();
  const { loading: serverLoading } = useServerConfig();

  if (serverLoading || authLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white }}>
        <ActivityIndicator size="large" color={colors.brand} />
      </View>
    );
  }

  return <NavigationContainer>{user ? <AppStack /> : <AuthStack />}</NavigationContainer>;
}
