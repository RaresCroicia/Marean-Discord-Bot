import { createCanvas, loadImage, Canvas } from 'canvas';
import axios from 'axios';

interface RuneInfo {
  name: string;
  icon: string;
}

export class ImageComposer {
  private readonly ICON_SIZE = 48;
  private readonly PADDING = 8;
  private readonly BACKGROUND_COLOR = '#0a1428';
  private readonly BORDER_COLOR = '#1e2d3d';

  async createRunesAndItemsImage(
    primaryRunes: (RuneInfo | null)[],
    secondaryRunes: (RuneInfo | null)[],
    itemIds: number[],
    baseUrl: string
  ): Promise<Buffer> {
    // Calculate canvas dimensions
    const keystoneSize = 56; // Keystone
    const normalSize = 40; // Regular runes
    const itemSize = 40; // Items
    const rowSpacing = 12;

    // Layout:
    // Row 1: Keystone + 3 primary runes + gap + 2 secondary runes
    // Row 2: Items (all items in one row)

    const row1Width = keystoneSize + this.PADDING +
                      (3 * normalSize) + (2 * this.PADDING) +
                      this.PADDING * 2 +
                      (2 * normalSize) + this.PADDING;

    const row2Width = (itemIds.length * itemSize) + ((itemIds.length - 1) * this.PADDING) + (this.PADDING * 2);

    const totalWidth = Math.max(row1Width, row2Width);
    const totalHeight = keystoneSize + rowSpacing + itemSize + (this.PADDING * 2);

    const canvas = createCanvas(totalWidth, totalHeight);
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = this.BACKGROUND_COLOR;
    ctx.fillRect(0, 0, totalWidth, totalHeight);

    let xPos = this.PADDING;
    let yPos = this.PADDING;

    try {
      // ROW 1: RUNES
      // Draw keystone (first primary rune, larger)
      if (primaryRunes[0]) {
        const keystoneUrl = `${baseUrl}/cdn/img/${primaryRunes[0].icon}`;
        const keystoneImg = await this.loadImageSafe(keystoneUrl);
        if (keystoneImg) {
          ctx.drawImage(keystoneImg, xPos, yPos, keystoneSize, keystoneSize);
        }
        xPos += keystoneSize + this.PADDING;
      }

      // Draw remaining primary runes (smaller, vertically centered with keystone)
      const runeYOffset = yPos + (keystoneSize - normalSize) / 2;
      for (let i = 1; i < primaryRunes.length; i++) {
        if (primaryRunes[i]) {
          const runeUrl = `${baseUrl}/cdn/img/${primaryRunes[i]!.icon}`;
          const runeImg = await this.loadImageSafe(runeUrl);
          if (runeImg) {
            ctx.drawImage(runeImg, xPos, runeYOffset, normalSize, normalSize);
          }
          xPos += normalSize + this.PADDING;
        }
      }

      // Separator line
      xPos += this.PADDING;
      ctx.strokeStyle = this.BORDER_COLOR;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(xPos, yPos);
      ctx.lineTo(xPos, yPos + keystoneSize);
      ctx.stroke();
      xPos += this.PADDING * 2;

      // Draw secondary runes
      for (const rune of secondaryRunes) {
        if (rune) {
          const runeUrl = `${baseUrl}/cdn/img/${rune.icon}`;
          const runeImg = await this.loadImageSafe(runeUrl);
          if (runeImg) {
            ctx.drawImage(runeImg, xPos, runeYOffset, normalSize, normalSize);
          }
          xPos += normalSize + this.PADDING;
        }
      }

      // ROW 2: ITEMS
      xPos = this.PADDING;
      yPos += keystoneSize + rowSpacing;

      // Draw items
      for (const itemId of itemIds) {
        const itemUrl = `${baseUrl}/cdn/${await this.getVersion(baseUrl)}/img/item/${itemId}.png`;
        const itemImg = await this.loadImageSafe(itemUrl);
        if (itemImg) {
          ctx.drawImage(itemImg, xPos, yPos, itemSize, itemSize);
        }
        xPos += itemSize + this.PADDING;
      }

    } catch (error) {
      console.error('Error creating composite image:', error);
    }

    return canvas.toBuffer('image/png');
  }

  private async loadImageSafe(url: string): Promise<any> {
    try {
      const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 5000 });
      return await loadImage(Buffer.from(response.data));
    } catch (error) {
      console.warn(`Failed to load image: ${url}`);
      return null;
    }
  }

  private async getVersion(baseUrl: string): Promise<string> {
    try {
      const response = await axios.get(`${baseUrl}/api/versions.json`);
      return response.data[0];
    } catch {
      return '13.24.1'; // Fallback version
    }
  }
}

export default new ImageComposer();
