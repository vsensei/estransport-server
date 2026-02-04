import dotenv from 'dotenv';

import type { LiveVehicleResponseType, TransportType } from '../types';

dotenv.config();

interface Config {
  port: number;
  nodeEnv: string;
  apiKey: string | null;
  apiUrl: string;
  mocksPath: string;
  transportDataUrl: string;
  useMockedData: boolean;
  liveVehicleTypeAdapter: Record<LiveVehicleResponseType, TransportType>;
}

const LIVE_VEHICLE_TYPE_ADAPTER: Record<
  LiveVehicleResponseType,
  TransportType
> = {
  '1': 'BUS',
  '2': 'BUS',
  '3': 'TRAM',
  '7': 'BUS',
};

const config: Config = {
  port: Number(process.env.PORT) || 3001,
  nodeEnv: process.env.NODE_ENV || 'development',
  apiKey: process.env.DIGITRANSIT_API_KEY || null,
  apiUrl: process.env.DIGITRASNIT_URL || '',
  mocksPath: `${__dirname}/../localMocks`,
  transportDataUrl: process.env.LIVE_DATA_URL || '',
  useMockedData: process.env.USE_MOCKED_DATA === 'true',
  liveVehicleTypeAdapter: LIVE_VEHICLE_TYPE_ADAPTER,
};

export default config;
