import { Request, Response } from 'express';
import { readFile } from 'fs/promises';
import config from '../config/config';

import type {
  LiveVehicleInfo,
  LiveVehicleResponseLine,
  LiveVehicleResponseType,
} from '../types';

let mockGpsFile: Record<string, LiveVehicleInfo[]> = {};

const getVehicleType = (liveVehicleResponseType: LiveVehicleResponseType) =>
  config.liveVehicleTypeAdapter[liveVehicleResponseType];

const calculateTransportData = (gpsResponse: string) => {
  const transportCoordinates = gpsResponse
    .split(/\n/)
    .reduce<Record<string, LiveVehicleInfo[]>>((acc, line) => {
      const liveVehicleResponse = line.split(',');

      if (liveVehicleResponse.length !== 10) {
        return acc;
      }

      /* eslint-disable @typescript-eslint/no-unused-vars */
      const [
        lineType,
        lineNumber,
        multipliedLon,
        multipliedLat,
        speedKmh,
        headingDegreesString,
        vehicleNumber,
        vehicleType,
        ridesAmount,
        endStopName,
      ] = <LiveVehicleResponseLine>liveVehicleResponse;
      /* eslint-enable @typescript-eslint/no-unused-vars */

      const searchLine = `${getVehicleType(lineType)}-${lineNumber}`;

      if (!acc[searchLine]) {
        acc[searchLine] = [];
      }

      return {
        ...acc,
        [searchLine]: [
          ...acc[searchLine],
          {
            lon: Number(multipliedLon) / 1000000,
            lat: Number(multipliedLat) / 1000000,
            headingDegrees: Number(headingDegreesString),
            endStopName,
          },
        ],
      };
    }, {});

  return transportCoordinates;
};

const updateMockedTransportData = async (fileNumber: number) => {
  console.log('Current file: ' + `gps[${fileNumber.toString()}].txt`);

  const currentFile = await readFile(
    `${config.mocksPath}/gpsf/gps[${fileNumber.toString()}].txt`,
    'utf-8',
  );

  return calculateTransportData(currentFile.trim());
};

const fetchRemoteTransportData = async () => {
  const response = await fetch(config.transportDataUrl);

  if (!response.ok) {
    throw new Error('Failed to fetch external file');
  }

  const text = await response.text();

  return calculateTransportData(text.trim());
};

const handleMockIntervalTick = async (i: number) => {
  mockGpsFile = await updateMockedTransportData(i);
};

const handleRealIntervalTick = async () => {
  mockGpsFile = await fetchRemoteTransportData();

  console.log(
    'mockGpsFileKeys',
    Object.keys(mockGpsFile).filter((str) => str.includes('TRAM')),
  );
};

const setupMockInterval = () => {
  let i = 0;

  void handleMockIntervalTick(i++);

  setInterval(() => {
    void handleMockIntervalTick(i++);
    if (i >= 20) {
      i = 0;
    }
  }, 5000);
};

const setupRealInterval = () => {
  void handleRealIntervalTick();

  setInterval(() => {
    void handleRealIntervalTick();
  }, 10000);
};

export const setupInterval = () => {
  if (config.useMockedData) {
    setupMockInterval();
  } else {
    setupRealInterval();
  }
};

setupInterval();

const setupOpenLiveDataStream = (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  console.log('Client connected to the data stream started');
};

const setupCloseLiveDataStream = (req: Request, interval: NodeJS.Timeout) => {
  req.on('close', () => {
    clearInterval(interval);
    console.log('Client disconnected from live data stream');
  });
};

export const getRouteLiveData = (req: Request, res: Response) => {
  const { lineQuery } = req.params;

  if (!lineQuery || typeof lineQuery !== 'string') {
    throw new Error('Line query has not been provided or it is corrupted.');
  }

  if (!mockGpsFile[lineQuery]) {
    throw new Error('No data is provided for this route.');
  }

  setupOpenLiveDataStream(req, res);

  const interval = setInterval(() => {
    res.write(`data: ${JSON.stringify(mockGpsFile[lineQuery])}\n\n`);
  }, 5000);

  setupCloseLiveDataStream(req, interval);
};

export const getRoutesLiveData = (req: Request, res: Response) => {
  const { linesQuery } = req.params;

  if (!linesQuery || typeof linesQuery !== 'string') {
    throw new Error('Lines query has not been provided or it is corrupted.');
  }

  const parsedLinesQuery = JSON.parse(linesQuery) as string[];

  if (!Array.isArray(parsedLinesQuery)) {
    throw new Error('Lines query is corrupted.');
  }

  if (parsedLinesQuery.every((vehicleLine) => !mockGpsFile[vehicleLine])) {
    throw new Error('No data is provided for these routes.');
  }

  setupOpenLiveDataStream(req, res);

  const interval = setInterval(() => {
    const message = parsedLinesQuery.reduce(
      (acc, vehicleLine) => ({
        ...acc,
        [vehicleLine]: mockGpsFile[vehicleLine],
      }),
      {},
    );
    res.write(`data: ${JSON.stringify(message)}\n\n`);
  }, 5000);

  setupCloseLiveDataStream(req, interval);
};
