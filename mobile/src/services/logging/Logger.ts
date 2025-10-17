import {
  logger as rnLogger,
  configLoggerType,
  consoleTransport,
} from 'react-native-logs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: number;
  metadata?: any;
  platform: string;
}

class LoggerService {
  private rnLogger: any;
  private logs: LogEntry[] = [];
  private readonly MAX_STORED_LOGS = 500;
  private readonly LOGS_STORAGE_KEY = '@app_logs';

  constructor() {
    this.initializeLogger();
    this.loadStoredLogs();
  }

  private initializeLogger(): void {
    const defaultConfig: configLoggerType = {
      severity: __DEV__ ? 'debug' : 'error',
      transport: [consoleTransport],
      transportOptions: {
        colors: {
          info: 'blueBright',
          warn: 'yellowBright',
          error: 'redBright',
        },
      },
    };

    this.rnLogger = rnLogger.createLogger(defaultConfig);
  }

  private async loadStoredLogs(): Promise<void> {
    try {
      const storedLogs = await AsyncStorage.getItem(this.LOGS_STORAGE_KEY);
      if (storedLogs) {
        this.logs = JSON.parse(storedLogs);
      }
    } catch (error) {
      console.error('Failed to load stored logs:', error);
    }
  }

  private async storeLogs(): Promise<void> {
    try {
      // Only store recent logs to avoid storage bloat
      const recentLogs = this.logs.slice(-this.MAX_STORED_LOGS);
      await AsyncStorage.setItem(
        this.LOGS_STORAGE_KEY,
        JSON.stringify(recentLogs)
      );
    } catch (error) {
      console.error('Failed to store logs:', error);
    }
  }

  private addLogEntry(level: LogLevel, message: string, metadata?: any): void {
    const logEntry: LogEntry = {
      level,
      message,
      timestamp: Date.now(),
      metadata,
      platform: Platform.OS,
    };

    this.logs.push(logEntry);

    // Limit logs array size
    if (this.logs.length > this.MAX_STORED_LOGS) {
      this.logs = this.logs.slice(-this.MAX_STORED_LOGS);
    }

    // Store logs periodically (every 10 logs)
    if (this.logs.length % 10 === 0) {
      this.storeLogs();
    }
  }

  public debug(message: string, metadata?: any): void {
    this.rnLogger.debug(message, metadata);
    this.addLogEntry(LogLevel.DEBUG, message, metadata);
  }

  public info(message: string, metadata?: any): void {
    this.rnLogger.info(message, metadata);
    this.addLogEntry(LogLevel.INFO, message, metadata);
  }

  public warn(message: string, metadata?: any): void {
    this.rnLogger.warn(message, metadata);
    this.addLogEntry(LogLevel.WARN, message, metadata);
  }

  public error(message: string, error?: any): void {
    this.rnLogger.error(message, error);
    this.addLogEntry(LogLevel.ERROR, message, error);
  }

  public getLogs(level?: LogLevel, since?: number): LogEntry[] {
    let filteredLogs = this.logs;

    if (level !== undefined) {
      filteredLogs = filteredLogs.filter(log => log.level >= level);
    }

    if (since) {
      filteredLogs = filteredLogs.filter(log => log.timestamp >= since);
    }

    return filteredLogs;
  }

  public async exportLogs(): Promise<string> {
    const exportData = {
      timestamp: Date.now(),
      platform: Platform.OS,
      logs: this.logs,
    };

    return JSON.stringify(exportData, null, 2);
  }

  public clearLogs(): void {
    this.logs = [];
    AsyncStorage.removeItem(this.LOGS_STORAGE_KEY);
  }
}

export const logger = new LoggerService();
