import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from datetime import datetime, timedelta
import pickle
import os
import logging

logger = logging.getLogger(__name__)

class AnomalyDetector:
    def __init__(self, model_path='models/isolation_forest.pkl'):
        self.model_path = model_path
        self.model = None
        self.scaler = StandardScaler()
        self.is_trained = False
        self.feature_columns = [
            'packet_size', 'src_port', 'dst_port', 'hour', 'day_of_week',
            'protocol_tcp', 'protocol_udp', 'protocol_icmp'
        ]
        
        # Create models directory if it doesn't exist
        os.makedirs(os.path.dirname(model_path), exist_ok=True)
        
        # Load existing model if available
        self._load_model()
        
        # Initialize with default model if no trained model exists
        if not self.is_trained:
            self._initialize_default_model()
    
    def _initialize_default_model(self):
        """Initialize with default Isolation Forest model"""
        self.model = IsolationForest(
            contamination=0.1,  # Expect 10% of data to be anomalous
            random_state=42,
            n_estimators=100
        )
        logger.info("Initialized default Isolation Forest model")
    
    def _extract_features(self, packet_data):
        """Extract features from packet data for ML model"""
        features = {}
        
        # Basic features
        features['packet_size'] = packet_data.get('packet_size', 0)
        features['src_port'] = packet_data.get('src_port', 0) or 0
        features['dst_port'] = packet_data.get('dst_port', 0) or 0
        
        # Time-based features
        timestamp = packet_data.get('timestamp', datetime.utcnow())
        if isinstance(timestamp, str):
            timestamp = datetime.fromisoformat(timestamp)
        
        features['hour'] = timestamp.hour
        features['day_of_week'] = timestamp.weekday()
        
        # Protocol features (one-hot encoding)
        protocol = packet_data.get('protocol', 'OTHER')
        features['protocol_tcp'] = 1 if protocol == 'TCP' else 0
        features['protocol_udp'] = 1 if protocol == 'UDP' else 0
        features['protocol_icmp'] = 1 if protocol == 'ICMP' else 0
        
        return features
    
    def detect_anomaly(self, packet_data):
        """Detect if packet is anomalous"""
        try:
            # Extract features
            features = self._extract_features(packet_data)
            
            # Convert to DataFrame
            feature_df = pd.DataFrame([features])
            
            # Ensure all required columns are present
            for col in self.feature_columns:
                if col not in feature_df.columns:
                    feature_df[col] = 0
            
            # Select and order features
            feature_df = feature_df[self.feature_columns]
            
            if not self.is_trained:
                # If model isn't trained, use simple threshold-based detection
                return self._threshold_based_detection(features)
            
            # Scale features
            features_scaled = self.scaler.transform(feature_df)
            
            # Predict anomaly
            anomaly_prediction = self.model.predict(features_scaled)[0]
            anomaly_score = self.model.decision_function(features_scaled)[0]
            
            # Convert to boolean (Isolation Forest returns -1 for anomalies, 1 for normal)
            is_anomaly = anomaly_prediction == -1
            
            # Normalize score to 0-1 range
            normalized_score = max(0, min(1, (0.5 - anomaly_score) * 2))
            
            return is_anomaly, normalized_score
            
        except Exception as e:
            logger.error(f"Error in anomaly detection: {e}")
            return False, 0.0
    
    def _threshold_based_detection(self, features):
        """Simple threshold-based anomaly detection as fallback"""
        anomaly_score = 0.0
        
        # Large packet size
        if features['packet_size'] > 1500:
            anomaly_score += 0.3
        
        # Unusual ports
        if features['dst_port'] > 49152 or features['src_port'] > 49152:
            anomaly_score += 0.2
        
        # Unusual time (late night/early morning)
        if features['hour'] < 6 or features['hour'] > 22:
            anomaly_score += 0.1
        
        # Weekend activity
        if features['day_of_week'] >= 5:
            anomaly_score += 0.1
        
        is_anomaly = anomaly_score > 0.5
        return is_anomaly, min(1.0, anomaly_score)
    
    def train_model(self, training_data):
        """Train the anomaly detection model with historical data"""
        try:
            if len(training_data) < 100:
                logger.warning("Insufficient training data. Need at least 100 samples.")
                return False
            
            # Prepare training data
            df = pd.DataFrame(training_data)
            
            # Extract features for all samples
            feature_list = []
            for _, row in df.iterrows():
                features = self._extract_features(row.to_dict())
                feature_list.append(features)
            
            feature_df = pd.DataFrame(feature_list)
            
            # Ensure all required columns are present
            for col in self.feature_columns:
                if col not in feature_df.columns:
                    feature_df[col] = 0
            
            # Select and order features
            feature_df = feature_df[self.feature_columns]
            
            # Scale features
            features_scaled = self.scaler.fit_transform(feature_df)
            
            # Train model
            self.model.fit(features_scaled)
            self.is_trained = True
            
            # Save model
            self._save_model()
            
            logger.info(f"Model trained successfully with {len(training_data)} samples")
            return True
            
        except Exception as e:
            logger.error(f"Error training model: {e}")
            return False
    
    def _save_model(self):
        """Save trained model to disk"""
        try:
            model_data = {
                'model': self.model,
                'scaler': self.scaler,
                'is_trained': self.is_trained,
                'feature_columns': self.feature_columns
            }
            
            with open(self.model_path, 'wb') as f:
                pickle.dump(model_data, f)
            
            logger.info(f"Model saved to {self.model_path}")
            
        except Exception as e:
            logger.error(f"Error saving model: {e}")
    
    def _load_model(self):
        """Load trained model from disk"""
        try:
            if os.path.exists(self.model_path):
                with open(self.model_path, 'rb') as f:
                    model_data = pickle.load(f)
                
                self.model = model_data['model']
                self.scaler = model_data['scaler']
                self.is_trained = model_data['is_trained']
                self.feature_columns = model_data.get('feature_columns', self.feature_columns)
                
                logger.info(f"Model loaded from {self.model_path}")
                return True
                
        except Exception as e:
            logger.error(f"Error loading model: {e}")
        
        return False
    
    def retrain_with_feedback(self, packet_data, is_anomaly_feedback):
        """Update model with feedback from administrators"""
        # This would implement online learning or periodic retraining
        # For now, we'll log the feedback for future training
        logger.info(f"Received feedback: packet from {packet_data.get('src_ip')} is {'anomalous' if is_anomaly_feedback else 'normal'}")
        
        # In a production system, you would:
        # 1. Store this feedback in a database
        # 2. Periodically retrain the model with accumulated feedback
        # 3. Implement online learning algorithms for real-time updates
    
    def get_model_info(self):
        """Get information about the current model"""
        return {
            'is_trained': self.is_trained,
            'model_type': 'Isolation Forest',
            'feature_count': len(self.feature_columns),
            'features': self.feature_columns
        }