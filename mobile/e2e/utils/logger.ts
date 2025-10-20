import {
  logger as rnLogger,
  configLoggerType,
  consoleTransport,
} from 'react-native-logs';
import { Platform } from 'react-native';
import fs from 'fs/promises';
import path from 'path';

interface LogContext {
  testName?: string;
  platform?: string;
  device?: string;
  timestamp?: string;
  error?: Error | unknown;
  [key: string]: unknown;
}

interface E2ELogger {
  debug: (message: string, context?: LogContext) => void;
  info: (message: string, context?: LogContext) => void;
  warn: (message: string, context?: LogContext) => void;
  error: (message: string, context?: LogContext) => void;
  performance: (
    message: string,
    metrics: Record<string, number>,
    context?: LogContext
  ) => void;
  startGroup: (groupName: string) => void;
  endGroup: (groupName: string) => void;
}

/**
 * Custom file transport for E2E test logs
 */
const createFileTransport = () => {
  const logsDir = path.join(__dirname, '../../e2e/logs');
  const logFile = path.join(
    logsDir,
    `e2e-${new Date().toISOString().split('T')[0]}.log`
  );

  return {
    transport: async (log: {
      level: { text: string };
      msg: string;
      rawMsg?: unknown[];
    }) => {
      try {
        // Ensure logs directory exists
        await fs.mkdir(logsDir, { recursive: true });

        const timestamp = new Date().toISOString();
        const logLine = `[${timestamp}] ${log.level.text.toUpperCase()}: ${log.msg}\n`;

        if (log.rawMsg && log.rawMsg.length > 1) {
          const contextData = JSON.stringify(log.rawMsg[1], null, 2);
          const fullLogLine = `${logLine}Context: ${contextData}\n---\n`;
          await fs.appendFile(logFile, fullLogLine);
        } else {
          await fs.appendFile(logFile, `${logLine}---\n`);
        }
      } catch (error) {
        // Fallback to console if file writing fails
        console.error('Failed to write to log file:', error);
        console.log(log);
      }
    },
  };
};

/**
 * Configure E2E test logger with multiple transports
 */
const config: configLoggerType = {
  severity: __DEV__ ? 'debug' : 'info',
  transport: [consoleTransport, createFileTransport().transport],
  transportOptions: {
    colors: {
      info: 'blueBright',
      warn: 'yellowBright',
      error: 'redBright',
      debug: 'white',
    },
  },
};

const baseLogger = rnLogger.createLogger(config);

/**
 * Enhanced E2E logger with structured logging and context
 */
class E2ELoggerImpl implements E2ELogger {
  private currentGroup: string | null = null;
  private groupDepth: number = 0;

  private formatMessage(message: string): string {
    const indent = '  '.repeat(this.groupDepth);
    const groupPrefix = this.currentGroup ? `[${this.currentGroup}] ` : '';
    return `${indent}${groupPrefix}${message}`;
  }

  private enhanceContext(context?: LogContext): LogContext {
    return {
      platform: Platform.OS,
      timestamp: new Date().toISOString(),
      ...(context || {}),
    };
  }

  debug(message: string, context?: LogContext): void {
    const enhancedContext = this.enhanceContext(context);
    baseLogger.debug(this.formatMessage(message), enhancedContext);
  }

  info(message: string, context?: LogContext): void {
    const enhancedContext = this.enhanceContext(context);
    baseLogger.info(this.formatMessage(message), enhancedContext);
  }

  warn(message: string, context?: LogContext): void {
    const enhancedContext = this.enhanceContext(context);
    baseLogger.warn(this.formatMessage(message), enhancedContext);
  }

  error(message: string, context?: LogContext): void {
    const enhancedContext = this.enhanceContext(context);

    // Handle Error objects properly
    if (enhancedContext.error) {
      if (enhancedContext.error instanceof Error) {
        enhancedContext.errorMessage = enhancedContext.error.message;
        enhancedContext.errorStack = enhancedContext.error.stack;
      } else {
        enhancedContext.errorMessage = String(enhancedContext.error);
      }
    }

    baseLogger.error(this.formatMessage(message), enhancedContext);
  }

  performance(
    message: string,
    metrics: Record<string, number>,
    context?: LogContext
  ): void {
    const enhancedContext = this.enhanceContext({
      ...context,
      metrics,
      type: 'performance',
    });

    const metricsString = Object.entries(metrics)
      .map(([key, value]) => `${key}: ${value}ms`)
      .join(', ');

    baseLogger.info(
      this.formatMessage(`${message} | ${metricsString}`),
      enhancedContext
    );
  }

  startGroup(groupName: string): void {
    this.currentGroup = groupName;
    this.groupDepth++;
    this.info(`🔽 Starting group: ${groupName}`);
  }

  endGroup(groupName: string): void {
    this.info(`🔼 Ending group: ${groupName}`);
    this.groupDepth = Math.max(0, this.groupDepth - 1);

    if (this.groupDepth === 0) {
      this.currentGroup = null;
    }
  }
}

// Export singleton instance
export const logger: E2ELogger = new E2ELoggerImpl();

/**
 * Test-specific logger factory
 */
export const createTestLogger = (testName: string): E2ELogger => {
  return {
    debug: (message: string, context?: LogContext) =>
      logger.debug(message, { ...context, testName }),
    info: (message: string, context?: LogContext) =>
      logger.info(message, { ...context, testName }),
    warn: (message: string, context?: LogContext) =>
      logger.warn(message, { ...context, testName }),
    error: (message: string, context?: LogContext) =>
      logger.error(message, { ...context, testName }),
    performance: (
      message: string,
      metrics: Record<string, number>,
      context?: LogContext
    ) => logger.performance(message, metrics, { ...context, testName }),
    startGroup: (groupName: string) =>
      logger.startGroup(`${testName} - ${groupName}`),
    endGroup: (groupName: string) =>
      logger.endGroup(`${testName} - ${groupName}`),
  };
};

/**
 * Utility function to log test assertion results
 */
export const logAssertion = (
  description: string,
  passed: boolean,
  actual?: unknown,
  expected?: unknown
): void => {
  const emoji = passed ? '✅' : '❌';
  const message = `${emoji} Assertion: ${description}`;

  if (passed) {
    logger.debug(message, { passed, actual, expected });
  } else {
    logger.error(message, { passed, actual, expected });
  }
};

/**
 * Utility function to measure and log execution time
 */
export const measureExecutionTime = async <T>(
  operationName: string,
  operation: () => Promise<T>,
  context?: LogContext
): Promise<T> => {
  const startTime = Date.now();
  logger.debug(`⏱️ Starting: ${operationName}`);

  try {
    const result = await operation();
    const executionTime = Date.now() - startTime;

    logger.performance(
      `Operation completed: ${operationName}`,
      { executionTime },
      context
    );

    return result;
  } catch (error) {
    const executionTime = Date.now() - startTime;

    logger.error(`Operation failed: ${operationName}`, {
      ...context,
      error,
      executionTime,
    });

    throw error;
  }
};
