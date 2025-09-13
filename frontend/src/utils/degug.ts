// Simple debug logger without external dependencies
export class DebugLogger {
  static logs: string[] = [];

  static log(message: string, data?: any) {
    const logMessage = `[DEBUG] ${new Date().toLocaleTimeString()}: ${message} ${data ? JSON.stringify(data) : ''}`;
    console.log(logMessage);
    this.logs.push(logMessage);
  }

  static error(message: string, error: any) {
    const errorMessage = `[ERROR] ${new Date().toLocaleTimeString()}: ${message} ${error?.message || error}`;
    console.error(errorMessage, error);
    this.logs.push(errorMessage);
  }

  static clearLogs() {
    this.logs = [];
  }

  static getLogs(): string[] {
    return this.logs;
  }
}