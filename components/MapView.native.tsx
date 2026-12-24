import React from 'react';
import RNMapView, {
  Marker as RNMarker,
  Polyline as RNPolyline,
  PROVIDER_GOOGLE as RN_PROVIDER_GOOGLE,
} from 'react-native-maps';
import {
  AegisMapViewProps,
  AegisMarkerProps,
  AegisPolylineProps,
} from './MapView.types';

export const PROVIDER_GOOGLE = RN_PROVIDER_GOOGLE;

export function Marker(props: AegisMarkerProps) {
  return <RNMarker {...props} />;
}

export function Polyline(props: AegisPolylineProps) {
  return <RNPolyline {...props} />;
}

export default function MapView(props: AegisMapViewProps) {
  return (
    <RNMapView
      style={props.style}
      provider={props.provider === 'google' ? RN_PROVIDER_GOOGLE : undefined}
      initialRegion={props.initialRegion}
      region={props.region}
      showsUserLocation={props.showsUserLocation}
      showsMyLocationButton={props.showsMyLocationButton}
    >
      {props.children}
    </RNMapView>
  );
}
