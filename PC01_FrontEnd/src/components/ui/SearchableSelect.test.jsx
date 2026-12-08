/*
 * @institucion   Universidad Nacional de Loja
 * @carrera       Pedagogía de las Ciencias Experimentales - Informática
 * @asignatura    Programación Web
 * @docente       Johnny H. Sánchez L.
 * @proyecto      Sistema de Gestión de Prácticas (SGP)
 * @estudiante    Cristhian Hipólito Girón Chamba (cristhian.giron@unl.edu.ec)
 * @file          SearchableSelect.test.jsx
 * @fecha         2026-12-07 11:08:36
 * @nota          Comprueba el comportamiento de el módulo Searchable Select mediante pruebas de regresión.
 */

import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { SearchableSelect } from './SearchableSelect';
import { Modal } from './Modal';

const options=Array.from({length:8},(_,index)=>({value:index+1,label:index===7?'Institución Árbol':`Institución ${index+1}`}));
function Choice({required=false,initial=''}) {
 const [value,setValue]=useState(initial);
 return <form aria-label="Elección"><SearchableSelect aria-label="Institución" options={options} value={value}
  name="institutionId" required={required} onChange={setValue} /><output aria-label="Valor elegido">{value}</output></form>;
}
test('searching is accent insensitive and typing never selects a record by itself',()=>{
 render(<Choice required />);const combo=screen.getByRole('combobox',{name:'Institución'});
 fireEvent.focus(combo);fireEvent.change(combo,{target:{value:'arbol'}});
 expect(screen.getByLabelText('Valor elegido')).toBeEmptyDOMElement();
 expect(screen.getByRole('form',{name:'Elección'})).toBeInvalid();
 fireEvent.click(screen.getByRole('option',{name:'Institución Árbol'}));
 expect(screen.getByLabelText('Valor elegido')).toHaveTextContent('8');
 expect(combo).toHaveValue('Institución Árbol');
 expect(screen.getByRole('form',{name:'Elección'})).toBeValid();
});
test('an optional selection can be cleared from the same control',()=>{
 render(<Choice initial={8} />);const combo=screen.getByRole('combobox',{name:'Institución'});
 fireEvent.focus(combo);fireEvent.click(screen.getByRole('option',{name:'Sin seleccionar'}));
 expect(screen.getByLabelText('Valor elegido')).toBeEmptyDOMElement();expect(combo).toHaveValue('');
});
test('keyboard navigation selects a filtered option with Enter',()=>{
 render(<Choice required />);const combo=screen.getByRole('combobox',{name:'Institución'});
 fireEvent.focus(combo);fireEvent.change(combo,{target:{value:'Institución 6'}});
 fireEvent.keyDown(combo,{key:'ArrowDown'});fireEvent.keyDown(combo,{key:'Enter'});
 expect(combo).toHaveValue('Institución 6');expect(screen.getByLabelText('Valor elegido')).toHaveTextContent('6');
});
function DialogChoice() {
 const [open,setOpen]=useState(true);
 return <Modal open={open} title="Formulario" onClose={()=>setOpen(false)}><Choice /></Modal>;
}
test('Escape closes the option list before closing its parent dialog',()=>{
 render(<DialogChoice />);const combo=screen.getByRole('combobox',{name:'Institución'});
 fireEvent.focus(combo);expect(screen.getByRole('listbox')).toBeInTheDocument();
 fireEvent.keyDown(combo,{key:'Escape'});expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
 expect(screen.getByRole('dialog',{name:'Formulario'})).toBeInTheDocument();
 fireEvent.keyDown(combo,{key:'Escape'});expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
test('a missing match keeps the current selection when dismissed',()=>{
 render(<Choice initial={8} />);const combo=screen.getByRole('combobox',{name:'Institución'});
 fireEvent.focus(combo);fireEvent.change(combo,{target:{value:'inexistente'}});
 expect(screen.getByText('No hay coincidencias.')).toBeInTheDocument();
 fireEvent.keyDown(combo,{key:'Escape'});expect(combo).toHaveValue('Institución Árbol');
 expect(screen.getByLabelText('Valor elegido')).toHaveTextContent('8');
});
