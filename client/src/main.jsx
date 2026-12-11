import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App.jsx';
import { Session } from './context/Session.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter><Session><App /></Session></BrowserRouter>,
);
