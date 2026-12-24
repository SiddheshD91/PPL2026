import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { createPlayer } from '../services/playerService';
import { preparePlayerPhoto } from '../services/photoService';
import { getErrorMessage } from '../utils/errors';
import { cleanPlayerName } from '../utils/registration';

export const usePlayerRegistration = () => {
  const [formData, setFormData] = useState({
    name: '',
    photo: null as File | null,
    tshirtSize: '' as number | string,
    dob: '',
  });
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [registeredName, setRegisteredName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const photoRequest = useRef(0);
  const submittingRef = useRef(false);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'tshirtSize' ? (value === '' ? '' : parseInt(value, 10)) : value,
    }));
  };

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const request = ++photoRequest.current;
    setPreparingPhoto(true);
    setError(null);
    setFormData((prev) => ({ ...prev, photo: null }));
    setPreviewUrl(null);
    try {
      const photo = await preparePlayerPhoto(file);
      if (request !== photoRequest.current) return;
      setFormData((prev) => ({ ...prev, photo }));
      const reader = new FileReader();
      reader.onloadend = () => {
        if (request === photoRequest.current) setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(photo);
    } catch (err) {
      if (request === photoRequest.current)
        setError(err instanceof Error ? err.message : 'Unable to open this photo. Try a JPG image');
    } finally {
      if (request === photoRequest.current) setPreparingPhoto(false);
    }
  };

  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      setError('Full Name is required');
      return false;
    }
    if (!formData.photo) {
      setError('Profile Photo is required');
      return false;
    }
    const size =
      typeof formData.tshirtSize === 'string'
        ? parseInt(formData.tshirtSize, 10)
        : formData.tshirtSize;
    if (!formData.tshirtSize || isNaN(size) || size < 10 || size > 50) {
      setError('T-shirt size must be a number between 10 and 50');
      return false;
    }
    if (!formData.dob) {
      setError('Date of Birth is required');
      return false;
    }
    const birthDate = new Date(formData.dob);
    const today = new Date();
    if (birthDate > today) {
      setError('Date of Birth cannot be in the future');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (preparingPhoto || submittingRef.current || success) return;
    setError(null);
    setSuccess(false);

    if (!validateForm()) {
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    try {
      const size =
        typeof formData.tshirtSize === 'string'
          ? parseInt(formData.tshirtSize, 10)
          : formData.tshirtSize;
      await createPlayer(formData.name.trim(), formData.photo!, size, formData.dob);
      setRegisteredName(cleanPlayerName(formData.name));
      setSuccess(true);
      setFormData({
        name: '',
        photo: null,
        tshirtSize: '',
        dob: '',
      });
      setPreviewUrl(null);
      // Reset file input
      const fileInput = document.getElementById('photo') as HTMLInputElement;
      if (fileInput) fileInput.value = '';
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to register player. Please try again.'));
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return {
    formData,
    previewUrl,
    loading,
    success,
    registeredName,
    error,
    preparingPhoto,
    handleInputChange,
    handlePhotoChange,
    handleSubmit,
  };
};
