import axios, { AxiosInstance } from 'axios';
import { getRegionInfo } from '../utils/regions';
import { retryWithBackoff } from '../utils/retry';

export interface SummonerData {
  id: string;
  accountId: string;
  puuid: string;
  name: string;
  profileIconId: number;
  summonerLevel: number;
}

export interface AccountData {
  puuid: string;
  gameName: string;
  tagLine: string;
}

export interface MatchData {
  metadata: {
    matchId: string;
    participants: string[];
  };
  info: {
    gameCreation: number;
    gameDuration: number;
    gameMode: string;
    gameType: string;
    queueId: number;
    participants: ParticipantData[];
  };
}

export interface ParticipantData {
  puuid: string;
  summonerName: string;
  championName: string;
  championId: number;
  teamId: number;
  kills: number;
  deaths: number;
  assists: number;
  totalDamageDealtToChampions: number;
  totalDamageTaken: number;
  goldEarned: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  visionScore: number;
  wardsPlaced: number;
  wardsKilled: number;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  item6: number;
  summoner1Id: number;
  summoner2Id: number;
  perks: {
    styles: Array<{
      description: string;
      selections: Array<{
        perk: number;
        var1: number;
        var2: number;
        var3: number;
      }>;
      style: number;
    }>;
  };
  win: boolean;
  champLevel: number;
  totalHeal: number;
  timeCCingOthers: number;
  doubleKills: number;
  tripleKills: number;
  quadraKills: number;
  pentaKills: number;
}

class RiotApiService {
  private apiKey: string;
  private platformClients: Map<string, AxiosInstance>;
  private regionalClients: Map<string, AxiosInstance>;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.platformClients = new Map();
    this.regionalClients = new Map();
  }

  private getPlatformClient(platform: string): AxiosInstance {
    if (!this.platformClients.has(platform)) {
      const client = axios.create({
        baseURL: `https://${platform}.api.riotgames.com`,
        headers: {
          'X-Riot-Token': this.apiKey,
        },
      });
      this.platformClients.set(platform, client);
    }
    return this.platformClients.get(platform)!;
  }

  private getRegionalClient(region: string): AxiosInstance {
    if (!this.regionalClients.has(region)) {
      const client = axios.create({
        baseURL: `https://${region}.api.riotgames.com`,
        headers: {
          'X-Riot-Token': this.apiKey,
        },
      });
      this.regionalClients.set(region, client);
    }
    return this.regionalClients.get(region)!;
  }

  async getAccountByRiotId(gameName: string, tagLine: string, region: string): Promise<AccountData> {
    const regionInfo = getRegionInfo(region);
    if (!regionInfo) {
      throw new Error(`Invalid region: ${region}`);
    }

    console.log(`🔍 Looking up account: ${gameName}#${tagLine} in region ${region.toUpperCase()}`);

    const client = this.getRegionalClient(regionInfo.region);
    const response = await retryWithBackoff(() =>
      client.get<AccountData>(
        `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`
      )
    );
    console.log(`✓ Found account with PUUID: ${response.data.puuid.substring(0, 20)}...`);
    return response.data;
  }

  async getSummonerByPuuid(puuid: string, region: string): Promise<SummonerData> {
    const regionInfo = getRegionInfo(region);
    if (!regionInfo) {
      throw new Error(`Invalid region: ${region}`);
    }

    const client = this.getPlatformClient(regionInfo.platform);
    const response = await client.get<SummonerData>(`/lol/summoner/v4/summoners/by-puuid/${puuid}`);
    return response.data;
  }

  async getMatchHistory(puuid: string, region: string, count: number = 1): Promise<string[]> {
    const regionInfo = getRegionInfo(region);
    if (!regionInfo) {
      throw new Error(`Invalid region: ${region}`);
    }

    console.log(`🔍 Fetching match history for PUUID: ${puuid.substring(0, 20)}... (region: ${regionInfo.region})`);

    const client = this.getRegionalClient(regionInfo.region);
    const response = await retryWithBackoff(() =>
      client.get<string[]>(
        `/lol/match/v5/matches/by-puuid/${puuid}/ids`,
        { params: { count } }
      )
    );
    console.log(`✓ Found ${response.data.length} matches`);
    return response.data;
  }

  async getMatchDetails(matchId: string, region: string): Promise<MatchData> {
    const regionInfo = getRegionInfo(region);
    if (!regionInfo) {
      throw new Error(`Invalid region: ${region}`);
    }

    console.log(`🔍 Fetching match details for: ${matchId}`);

    const client = this.getRegionalClient(regionInfo.region);
    const response = await retryWithBackoff(() =>
      client.get<MatchData>(`/lol/match/v5/matches/${matchId}`)
    );
    console.log(`✓ Match details retrieved successfully`);
    return response.data;
  }

  async getLastMatch(gameName: string, tagLine: string, region: string): Promise<{ match: MatchData; participant: ParticipantData }> {
    // Get account data
    const account = await this.getAccountByRiotId(gameName, tagLine, region);

    // Get match history
    const matches = await this.getMatchHistory(account.puuid, region, 1);

    if (matches.length === 0) {
      throw new Error('No matches found for this player');
    }

    // Get match details
    const matchData = await this.getMatchDetails(matches[0], region);

    // Find the participant data for this player
    const participant = matchData.info.participants.find(p => p.puuid === account.puuid);

    if (!participant) {
      throw new Error('Player data not found in match');
    }

    return { match: matchData, participant };
  }
}

export default RiotApiService;
