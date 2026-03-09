import { prisma } from "./db";
import fs from "fs";
import path from "path";

/**
 * Captures a screenshot of a project's domain and saves it locally.
 * This is triggered after a successful deployment.
 */
export async function captureScreenshot(projectId: string, deploymentId: string, domain: string) {
  if (!domain) return null;

  try {
    console.log(`[SCREENSHOT] Capturing for ${domain}...`);
    
    // Using Microlink's free API for screenshot capture
    // &embed=screenshot.url gives us the direct image URL from their cache
    const screenshotApiUrl = `https://api.microlink.io/?url=${encodeURIComponent(`https://${domain}`)}&screenshot=true&embed=screenshot.url&waitFor=3000`;
    
    const response = await fetch(screenshotApiUrl);
    if (!response.ok) {
      throw new Error(`Microlink API returned ${response.status}`);
    }

    const imageBuffer = await response.arrayBuffer();
    
    // Ensure directory exists
    const previewsDir = path.join(process.cwd(), "public", "previews");
    if (!fs.existsSync(previewsDir)) {
      fs.mkdirSync(previewsDir, { recursive: true });
    }

    // Save to local public directory
    // We use deploymentId in filename to keep historical screenshots if needed, 
    // but we'll also update the project's primary preview.
    const filename = `${projectId}-${deploymentId}.png`;
    const filePath = path.join(previewsDir, filename);
    
    fs.writeFileSync(filePath, Buffer.from(imageBuffer));
    
    const localUrl = `/previews/${filename}`;

    // Update Project and Deployment records
    await prisma.$transaction([
      prisma.deployment.update({
        where: { id: deploymentId },
        data: { previewUrl: localUrl }
      }),
      prisma.project.update({
        where: { id: projectId },
        data: { previewUrl: localUrl }
      })
    ]);

    console.log(`[SCREENSHOT] Saved preview to ${localUrl}`);
    return localUrl;
  } catch (error) {
    console.error(`[SCREENSHOT] Failed for ${domain}:`, error);
    return null;
  }
}
