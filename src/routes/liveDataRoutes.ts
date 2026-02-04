import { Router } from 'express';
import {
  getRouteLiveData,
  getRoutesLiveData,
} from '../controllers/liveDataController';

const liveDataRouter = Router();

liveDataRouter.get('/route/:lineQuery', getRouteLiveData);
liveDataRouter.get('/routes/:linesQuery', getRoutesLiveData);

export default liveDataRouter;
