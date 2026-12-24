import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';

export interface LatLng {
  latitude: number;
  longitude: number;
}

export interface MapRegion extends LatLng {
  latitudeDelta: number;
  longitudeDelta: number;
}

export interface AegisMarkerProps {
  coordinate: LatLng;
  title?: string;
  description?: string;
  pinColor?: string;
}

export interface AegisPolylineProps {
  coordinates: LatLng[];
  strokeColor?: string;
  strokeWidth?: number;
}

export interface AegisMapViewProps {
  style?: StyleProp<ViewStyle>;
  provider?: string;
  initialRegion?: MapRegion;
  region?: MapRegion;
  showsUserLocation?: boolean;
  showsMyLocationButton?: boolean;
  children?: React.ReactNode;
}
