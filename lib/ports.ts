import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

/**
 * Check if a port is available
 */
export async function isPortAvailable(port: number): Promise<boolean> {
  try {
    const { stdout } = await execAsync(`lsof -ti:${port}`);
    // If lsof returns output, port is in use
    return stdout.trim().length === 0;
  } catch (error: any) {
    // lsof returns exit code 1 when no process found (port is available)
    if (error.code === 1) {
      return true;
    }
    throw error;
  }
}

/**
 * Get all ports currently in use by projects
 */
export async function getUsedPorts(): Promise<number[]> {
  const { prisma } = await import('@/lib/db');
  const projects = await prisma.project.findMany();
  return projects.map(p => p.port);
}

/**
 * Generate a random available port between min and max
 * @param min Minimum port number (default: 3000)
 * @param max Maximum port number (default: 9000)
 */
export async function generateAvailablePort(min: number = 3000, max: number = 9000): Promise<number> {
  const usedPorts = await getUsedPorts();
  const maxAttempts = 100;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    // Generate random port
    const port = Math.floor(Math.random() * (max - min + 1)) + min;

    // Check if port is used by our projects
    if (usedPorts.includes(port)) {
      continue;
    }

    // Check if port is available on the system
    const available = await isPortAvailable(port);
    if (available) {
      return port;
    }
  }

  throw new Error(`Could not find an available port after ${maxAttempts} attempts`);
}

/**
 * Get next sequential available port starting from a base port
 * @param basePort Starting port to check from (default: 3000)
 */
export async function getNextAvailablePort(basePort: number = 3000): Promise<number> {
  const usedPorts = await getUsedPorts();
  const maxPort = 9000;

  for (let port = basePort; port <= maxPort; port++) {
    // Skip if used by our projects
    if (usedPorts.includes(port)) {
      continue;
    }

    // Check if available on system
    const available = await isPortAvailable(port);
    if (available) {
      return port;
    }
  }

  throw new Error(`No available ports found between ${basePort} and ${maxPort}`);
}
