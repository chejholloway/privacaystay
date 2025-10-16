# Logger Utility

This project uses `react-native-logs` for structured logging instead of console statements.

## Usage

```typescript
import log from '../utils/logger';

// Different log levels
log.debug('Debug information', { userId: 123 });
log.info('General information', { action: 'user_login' });
log.warn('Warning message', { issue: 'deprecated_api' });
log.error('Error occurred', error);
```

## Configuration

- **Development**: All log levels are shown in console with colors
- **Production**: Only error logs are shown (for performance)

## Log Levels

- `debug`: Detailed information for debugging
- `info`: General information about app flow
- `warn`: Warning messages for potential issues
- `error`: Error messages for exceptions and failures

## Benefits

- ✅ Structured logging with metadata
- ✅ Configurable log levels per environment
- ✅ Better performance in production
- ✅ Consistent logging format
- ✅ ESLint compliant (no console.log warnings)