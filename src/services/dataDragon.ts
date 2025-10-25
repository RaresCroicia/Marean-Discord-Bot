import axios from 'axios';

interface ItemData {
  name: string;
  description: string;
  plaintext: string;
}

interface RuneTree {
  id: number;
  key: string;
  icon: string;
  name: string;
  slots: Array<{
    runes: Array<{
      id: number;
      key: string;
      icon: string;
      name: string;
      shortDesc: string;
      longDesc: string;
    }>;
  }>;
}

class DataDragonService {
  private itemCache: Map<number, string> | null = null;
  private runeCache: Map<number, { name: string; icon: string }> | null = null;
  private runeTreeCache: Map<number, { name: string; icon: string }> | null = null;
  private version: string | null = null;
  private readonly BASE_URL = 'https://ddragon.leagueoflegends.com';

  async getLatestVersion(): Promise<string> {
    if (this.version) {
      return this.version;
    }

    const response = await axios.get<string[]>(`${this.BASE_URL}/api/versions.json`);
    this.version = response.data[0];
    return this.version;
  }

  async loadItems(): Promise<void> {
    if (this.itemCache) {
      return; // Already loaded
    }

    const version = await this.getLatestVersion();
    const response = await axios.get<{ data: Record<string, ItemData> }>(
      `${this.BASE_URL}/cdn/${version}/data/en_US/item.json`
    );

    this.itemCache = new Map();
    for (const [id, item] of Object.entries(response.data.data)) {
      this.itemCache.set(Number(id), item.name);
    }

    console.log(`✓ Loaded ${this.itemCache.size} items from Data Dragon`);
  }

  async getItemName(itemId: number): Promise<string> {
    if (!this.itemCache) {
      await this.loadItems();
    }

    return this.itemCache?.get(itemId) || `Unknown Item (${itemId})`;
  }

  async getItemNames(itemIds: number[]): Promise<string[]> {
    if (!this.itemCache) {
      await this.loadItems();
    }

    return itemIds.map(id => this.itemCache?.get(id) || `Unknown (${id})`);
  }

  getItemIconUrl(itemId: number): string {
    return `${this.BASE_URL}/cdn/${this.version}/img/item/${itemId}.png`;
  }

  async loadRunes(): Promise<void> {
    if (this.runeCache && this.runeTreeCache) {
      return; // Already loaded
    }

    const version = await this.getLatestVersion();
    const response = await axios.get<RuneTree[]>(
      `${this.BASE_URL}/cdn/${version}/data/en_US/runesReforged.json`
    );

    this.runeCache = new Map();
    this.runeTreeCache = new Map();

    for (const tree of response.data) {
      // Store tree info
      this.runeTreeCache.set(tree.id, {
        name: tree.name,
        icon: tree.icon
      });

      // Store all runes in this tree
      for (const slot of tree.slots) {
        for (const rune of slot.runes) {
          this.runeCache.set(rune.id, {
            name: rune.name,
            icon: rune.icon
          });
        }
      }
    }

    console.log(`✓ Loaded ${this.runeCache.size} runes and ${this.runeTreeCache.size} rune trees from Data Dragon`);
  }

  async getRuneName(runeId: number): Promise<string> {
    if (!this.runeCache) {
      await this.loadRunes();
    }

    return this.runeCache?.get(runeId)?.name || `Unknown Rune (${runeId})`;
  }

  async getRuneTreeName(treeId: number): Promise<string> {
    if (!this.runeTreeCache) {
      await this.loadRunes();
    }

    return this.runeTreeCache?.get(treeId)?.name || `Unknown Tree (${treeId})`;
  }

  getRuneIconUrl(iconPath: string): string {
    return `${this.BASE_URL}/cdn/img/${iconPath}`;
  }

  async getRuneInfo(runeId: number): Promise<{ name: string; icon: string } | null> {
    if (!this.runeCache) {
      await this.loadRunes();
    }

    return this.runeCache?.get(runeId) || null;
  }

  async getRuneTreeInfo(treeId: number): Promise<{ name: string; icon: string } | null> {
    if (!this.runeTreeCache) {
      await this.loadRunes();
    }

    return this.runeTreeCache?.get(treeId) || null;
  }

  getChampionIconUrl(championName: string): string {
    return `${this.BASE_URL}/cdn/${this.version}/img/champion/${championName}.png`;
  }
}

// Singleton instance
export default new DataDragonService();
