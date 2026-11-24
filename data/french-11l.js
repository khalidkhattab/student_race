/*
  اللغة الفرنسية – الصف الحادي عشر أدبي – الكورس الأول (2026–2027)
  المصدر: مذكرة Français 11 (Dossier 0 → Dossier 4).
*/
(function () {
  const { Q, M, C, T } = window.QB;
  const L1 = window.QB.L('f11lu1');

  const units = [
    {
      id: 'u1', name: 'Dossiers 0 – 4',
      lessons: [
        L1('l1', 'Dossier 0 : Premier Contact', 'Premier Contact', [
          Q('Vocabulaire', 'Les voyelles en français sont :', 'a – e – i – o – u – y', 'b – c – d – f – g', 'a – b – c – d – e', 'm – n – p – q – r'),
          Q('Nombres', '17 =', 'dix-sept', 'seize', 'dix-huit', 'soixante-dix'),
          Q('Nombres', '21 =', 'vingt et un', 'vingt-un', 'deux-un', 'vingt et deux'),
          Q('Vocabulaire', '« une gomme » =', 'ممحاة', 'مسطرة', 'مبراة', 'مقلمة'),
          Q('Vocabulaire', '« un taille-crayon » =', 'مبراة', 'قلم رصاص', 'مقص', 'سبورة'),
          Q('Vocabulaire', 'Au Koweït, le week-end est :', 'le vendredi et le samedi', 'le samedi et le dimanche', 'le jeudi et le vendredi', 'le dimanche et le lundi'),
          Q('Vocabulaire', 'En France, le week-end est :', 'le samedi et le dimanche', 'le vendredi et le samedi', 'le jeudi et le vendredi', 'le lundi et le mardi'),
          Q('Vocabulaire', 'En hiver, il fait …', 'froid', 'chaud', 'beau', 'mauvais'),
          Q('Vocabulaire', 'En été, il fait …', 'chaud', 'froid', 'mauvais', 'beau'),
          C('Vocabulaire', 'Classez les mois selon la saison :', ['L’hiver', 'Le printemps', 'L’été', 'L’automne'], [['Janvier', 0], ['Avril', 1], ['Juillet', 2], ['Octobre', 3], ['Février', 0], ['Août', 2]]),
          Q('Grammaire', 'Le pronom « on » se conjugue comme :', 'il', 'nous', 'vous', 'ils'),
          Q('Vocabulaire', '« Je ne comprends pas ! » =', 'لا أفهم', 'انتهيت', 'هل أستطيع القراءة؟', 'صباح الخير'),
          T('Vrai ou faux', '« Mardi » veut dire الثلاثاء.', true)
        ]),
        L1('l2', 'Dossier 1 : Une Rencontre', 'Une Rencontre', [
          Q('Compréhension', 'Quelle est la nationalité de Jean-Pierre ?', 'Il est français.', 'Il est koweïtien.', 'Il est belge.', 'Il est américain.'),
          Q('Compréhension', 'Où habite Jean-Pierre ?', 'À Paris.', 'Au Koweït.', 'À Londres.', 'À Lyon.'),
          Q('Compréhension', 'Est-ce que Hassan parle français ?', 'Oui, un peu.', 'Non, pas du tout.', 'Oui, très bien.', 'Il parle seulement arabe.'),
          Q('Compréhension', 'Jean-Pierre est au lycée :', '« Jules Verne »', '« Victor Hugo »', '« Molière »', '« Voltaire »'),
          Q('Vocabulaire', 'Le contraire de « bonjour » :', 'bonsoir', 'salut', 'au revoir', 'coucou'),
          Q('Vocabulaire', 'Le contraire de « beaucoup » :', 'peu', 'aussi', 'très', 'bien'),
          Q('Vocabulaire', 'Le même sens de « content » :', 'heureux', 'occupé', 'triste', 'fort'),
          Q('Vocabulaire', 'Le même sens de « lycéen » :', 'élève', 'professeur', 'directeur', 'docteur'),
          Q('Vocabulaire', '« la tante » =', 'العمة / الخالة', 'الجدة', 'الأخت', 'ابنة العم'),
          Q('Grammaire', 'Le féminin de « directeur » :', 'directrice', 'directeuse', 'directeure', 'directrise'),
          Q('Grammaire', 'Le féminin de « acteur » :', 'actrice', 'acteuse', 'acteure', 'actrise'),
          Q('Grammaire', 'Le féminin de « chanteur » :', 'chanteuse', 'chantrice', 'chanteure', 'chanteresse'),
          Q('Grammaire', 'Le féminin de « boulanger » :', 'boulangère', 'boulangeuse', 'boulangerie', 'boulangrice'),
          Q('Grammaire', 'Mona est …', 'koweïtienne', 'koweïtien', 'koweïtiens', 'koweïtiene'),
          Q('Grammaire', 'Brigitte est …', 'française', 'français', 'françaises', 'francaise'),
          Q('Grammaire', 'Mon amie est …', 'belge', 'belgienne', 'belgeuse', 'belgee'),
          Q('Grammaire', 'Nous … arabe.', 'parlons', 'parlez', 'parlent', 'parle'),
          Q('Grammaire', 'Ils … à Paris.', 'habitent', 'habitons', 'habitez', 'habites'),
          Q('Grammaire', 'Tu … comment ?', 't’appelles', 't’appelle', 't’appelons', 't’appelez'),
          Q('Grammaire', 'Nous … lycéens.', 'sommes', 'êtes', 'sont', 'suis'),
          Q('Grammaire', 'Vous … français ?', 'êtes', 'sommes', 'est', 'es'),
          C('Communication', 'Associez l’acte de parole à la phrase :', ['Saluer', 'Demander le nom', 'Dire la nationalité', 'Prendre congé'], [['Bonjour madame.', 0], ['Comment tu t’appelles ?', 1], ['Je suis allemand.', 2], ['À très bientôt.', 3]]),
          Q('Communication', 'Pour demander la profession on dit :', 'Qu’est-ce que tu fais ?', 'Tu habites où ?', 'Quel âge as-tu ?', 'Comment ça va ?')
        ]),
        L1('l3', 'Dossier 2 : Une Invitation', 'Une Invitation', [
          Q('Compréhension', 'Quel âge ont Hassan et Jean-Pierre ?', 'Dix-huit ans.', 'Seize ans.', 'Quinze ans.', 'Vingt ans.'),
          Q('Compréhension', 'Comment s’appelle la sœur de Jean-Pierre ?', 'Brigitte', 'Mona', 'Anne-Marie', 'Fatima'),
          Q('Compréhension', 'Jérôme, le frère de Jean-Pierre, a :', 'six ans', 'quinze ans', 'dix-huit ans', 'dix ans'),
          Q('Compréhension', 'Après l’école, Jean-Pierre aime :', 'jouer au tennis, faire du piano', 'jouer au football', 'la pêche et le voyage', 'faire du ski'),
          T('Compréhension', 'Chaque année, Hassan visite un pays.', true),
          T('Compréhension', 'La sœur de Jean-Pierre s’appelle Mona.', false),
          Q('Vocabulaire', 'Le contraire de « grand » :', 'petit', 'fort', 'jeune', 'moderne'),
          Q('Vocabulaire', 'Le même sens de « j’aime » :', 'j’adore', 'je déteste', 'je n’aime pas', 'je préfère pas'),
          Q('Vocabulaire', 'Le même sens de « ça va bien » :', 'ça marche', 'ça va mal', 'ça ne va pas', 'je déteste'),
          Q('Nombres', '80 =', 'quatre-vingts', 'huitante', 'soixante-vingt', 'quatre-dix'),
          Q('Nombres', '71 =', 'soixante et onze', 'soixante-dix-un', 'septante et un', 'soixante-onze-un'),
          Q('Nombres', '95 =', 'quatre-vingt-quinze', 'quatre-vingt-cinq', 'soixante-quinze', 'neuf-cinq'),
          Q('Grammaire', 'Je joue … football.', 'au', 'du', 'de la', 'aux'),
          Q('Grammaire', 'Il joue … piano.', 'du', 'au', 'aux', 'à la'),
          Q('Grammaire', 'Je fais … natation.', 'de la', 'du', 'au', 'la'),
          Q('Grammaire', 'Nous jouons … cartes.', 'aux', 'au', 'du', 'des'),
          Q('Grammaire', 'J’ai … frère et … sœur.', 'un / une', 'une / un', 'le / la', 'des / des'),
          Q('Grammaire', '… école est près de la maison.', 'L’', 'La', 'Le', 'Les'),
          Q('Grammaire', 'Mona va au club avec … amie.', 'son', 'sa', 'ses', 'ma'),
          Q('Grammaire', 'Tu as … livre, … stylos et … règle ?', 'ton / tes / ta', 'ta / tes / ton', 'tes / ton / ta', 'ton / ta / tes'),
          Q('Grammaire', 'Hassan … 18 ans.', 'a', 'est', 'as', 'ont'),
          Q('Grammaire', 'Je … au lycée en voiture.', 'vais', 'va', 'vas', 'allons'),
          Q('Grammaire', 'Ils … au cinéma.', 'vont', 'vais', 'allez', 'va'),
          Q('Grammaire', 'Nous … un chalet.', 'avons', 'avez', 'ont', 'sommes'),
          Q('Communication', 'Pour demander l’âge :', 'Quel âge as-tu ?', 'Comment ça va ?', 'Tu aimes quoi ?', 'Où habites-tu ?'),
          Q('Communication', 'Pour exprimer ce qu’on déteste :', 'Je n’aime pas le judo.', 'J’adore la natation.', 'Je préfère la lecture.', 'J’ai seize ans.')
        ]),
        L1('l4', 'Dossier 3 : Un Voyage', 'Un Voyage', [
          Q('Compréhension', 'Où va M. Mansour pour avoir les visas ?', 'À l’ambassade de France.', 'À l’aéroport.', 'À l’agence de voyage.', 'Au lycée.'),
          Q('Compréhension', 'Combien de vols y a-t-il pour Paris ?', 'Deux vols.', 'Un vol.', 'Trois vols.', 'Aucun vol.'),
          Q('Compréhension', 'Combien de places réserve M. Mansour ?', 'Deux places.', 'Une place.', 'Quatre places.', 'Trois places.'),
          Q('Compréhension', 'À quelle heure part le vol de dimanche ?', 'À 11 h. 30.', 'À minuit.', 'À 17 h. 30.', 'À 9 h.'),
          Q('Compréhension', 'Combien coûtent les billets ?', '525 dinars.', '500 dinars.', '250 dinars.', '747 dinars.'),
          Q('Compréhension', 'M. Mansour veut payer :', 'par carte visa', 'en espèces', 'par chèque', 'par paiement mobile'),
          Q('Vocabulaire', 'Pour avoir un visa, on va à :', 'l’ambassade', 'l’aéroport', 'la gare', 'l’hôtel'),
          Q('Vocabulaire', 'Pour faire une réservation, on va à :', 'l’agence de voyage', 'l’ambassade', 'la mosquée', 'la cafétéria'),
          Q('Vocabulaire', 'Le même sens de « un billet » :', 'un ticket', 'un bagage', 'un visa', 'un vol'),
          Q('Vocabulaire', 'Le même sens de « une valise » :', 'un bagage', 'un billet', 'une place', 'un séjour'),
          Q('Vocabulaire', 'Le même sens de « un voyageur » :', 'un passager', 'un employé', 'un client', 'un vendeur'),
          Q('Vocabulaire', 'Le contraire de « le départ » :', 'l’arrivée', 'le retour', 'le vol', 'la durée'),
          Q('Vocabulaire', 'Le contraire de « aller simple » :', 'aller-retour', 'retour simple', 'départ', 'séjour'),
          Q('Vocabulaire', 'Le contraire de « fermé » :', 'ouvert', 'réservé', 'prêt', 'possible'),
          Q('Vocabulaire', 'Le contraire de « midi » :', 'minuit', 'matin', 'soir', 'après-midi'),
          Q('Vocabulaire', '« Il est 5 h. 30 » =', 'Il est cinq heures et demie.', 'Il est cinq heures et quart.', 'Il est six heures moins le quart.', 'Il est cinq heures trois.'),
          Q('Vocabulaire', '« Il est 5 h. 45 » =', 'Il est six heures moins le quart.', 'Il est cinq heures et quart.', 'Il est cinq heures et demie.', 'Il est six heures et quart.'),
          Q('Grammaire', '… vas-tu au club ? – Je vais au club le matin.', 'Quand', 'Où', 'Qui', 'Combien'),
          Q('Grammaire', '… habites-tu ? – J’habite au Koweït.', 'Où', 'Quand', 'Comment', 'Pourquoi'),
          Q('Grammaire', '… de billets achètes-tu ? – J’achète 3 billets.', 'Combien', 'Quel', 'Comment', 'Qui'),
          Q('Grammaire', '… est-il absent ? – Parce qu’il est malade.', 'Pourquoi', 'Quand', 'Où', 'Comment'),
          Q('Grammaire', '… langues parlez-vous ?', 'Quelles', 'Quels', 'Quel', 'Quelle'),
          Q('Grammaire', '… est ta nationalité ?', 'Quelle', 'Quel', 'Quels', 'Quelles'),
          Q('Grammaire', 'Il faut … les tickets.', 'réserver', 'réserve', 'réservons', 'réservez'),
          Q('Grammaire', 'Nous allons au club pour … au tennis.', 'jouer', 'jouons', 'joue', 'jouez'),
          Q('Grammaire', 'Nous … préparer les valises.', 'voulons', 'veulent', 'voulez', 'veux'),
          Q('Grammaire', 'Mes amis … faire du ski.', 'peuvent', 'peut', 'pouvons', 'pouvez'),
          Q('Grammaire', 'Je … deux billets pour le dimanche. (poli)', 'voudrais', 'veux', 'veut', 'voulons'),
          Q('Communication', 'Pour demander le prix :', 'Combien coûte le billet ?', 'Quelle heure est-il ?', 'Il y a un vol pour Paris ?', 'Quand part l’avion ?'),
          Q('Communication', 'L’employé s’informe sur le billet :', 'Vous voulez un billet aller simple ?', 'Il est dix heures et quart.', 'Ça coûte 400 €.', 'À quelle heure est le départ ?')
        ]),
        L1('l5', 'Dossier 4 : Un Départ', 'Un Départ', [
          Q('Compréhension', 'Où arrive la famille Mansour ?', 'À l’aéroport du Koweït.', 'À l’ambassade.', 'À Paris.', 'Au centre-commercial.'),
          Q('Compréhension', 'Que demande l’employé à M. Mansour ?', 'Les passeports et les billets.', 'Les visas seulement.', 'Le prix des billets.', 'Les cadeaux.'),
          Q('Compréhension', 'Combien de kilos pèsent les valises ?', '18 et 20 kilos.', '10 et 15 kilos.', '20 et 25 kilos.', '18 kilos seulement.'),
          Q('Compréhension', 'De quelle couleur sont les valises ?', 'Rouge et noire.', 'Bleue et blanche.', 'Verte et jaune.', 'Noire et grise.'),
          Q('Compréhension', 'Qu’est-ce que M. Mansour prend à la cafétéria ?', 'Un café.', 'Un thé.', 'Un sandwich.', 'Un chocolat.'),
          Q('Compréhension', 'Où va Hassan ?', 'Au magasin de souvenirs.', 'À la cafétéria.', 'Au cinéma.', 'À la mosquée.'),
          Q('Compréhension', 'Pourquoi Mona achète des magazines ?', 'Pour les lire à bord.', 'Pour les offrir aux amis.', 'Pour son devoir.', 'Pour son père.'),
          Q('Vocabulaire', '« peser » =', 'يزن', 'يرسل', 'يقرأ', 'يحكي'),
          Q('Vocabulaire', '« envoyer » =', 'يرسل', 'يعود', 'يأكل', 'يزور'),
          Q('Vocabulaire', '« à bord » =', 'على متن الطائرة', 'في المطار', 'في الفندق', 'هناك'),
          Q('Vocabulaire', 'Le contraire de « tôt » :', 'tard', 'avant', 'ici', 'après'),
          Q('Vocabulaire', 'Le contraire de « ici » :', 'là-bas', 'tard', 'avant', 'voilà'),
          Q('Vocabulaire', 'Le contraire de « avant » :', 'après', 'tôt', 'tard', 'là-bas'),
          Q('Vocabulaire', '« faire du shopping » =', 'يتسوق', 'يلتقط صوراً', 'يتناول الغداء', 'يلعب ألعاب فيديو'),
          T('Vocabulaire', '« Bon voyage » veut dire رحلة سعيدة.', true)
        ])
      ]
    }
  ];

  window.SUBJECTS.push({ id: 'french11l', name: 'اللغة الفرنسية', icon: '🗼', color: '#1d4ed8', grade: 'الصف الحادي عشر أدبي', units });
})();
