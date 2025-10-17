import { logger, consoleTransport } from 'react-native-logs';

const defaultConfig = {
  severity: __DEV__ ? 'debug' : 'error',
  transport: __DEV__ ? [consoleTransport] : [],
  transportOptions: {
    colors: {
      info: 'blueBright' as const,
      warn: 'yellowBright' as const,
      error: 'redBright' as const,
    },
  },
};

const log = logger.createLogger(defaultConfig);

export { log };
export default log;
