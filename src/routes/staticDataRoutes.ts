import { Router } from 'express';
import {
  getAutocompleteLocations,
  getItineraries,
  getStopInfo,
  getStops,
} from '../controllers/staticDataController';

const staticDataRouter = Router();

staticDataRouter.get('/autocomplete/:searchQuery', getAutocompleteLocations);
staticDataRouter.get('/stopInfo/:stopId', getStopInfo);
staticDataRouter.get('/stops', getStops);
staticDataRouter.get('/itinerary', getItineraries);

export default staticDataRouter;
