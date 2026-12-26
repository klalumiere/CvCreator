(ns cv-creator.section-html-renderer
  (:require
   [clojure.string :as string]

   [selmer.parser :as selmer]

   [cv-creator.html-renderer]
   [cv-creator.section])
  (:import [cv_creator.section
            AutodidactTrainingItem
            AutodidactTrainingSection
            BulletPointSection
            EducationItem
            ExperienceItem
            HeadSection
            Item
            PhoneItem
            EducationSubitem
            OptionalCoursesSubitem
            RelevantReadingsSubitem
            Section
            WebPageItem]))
(declare
 render-entry
 render-list
 render-section)


(extend-type AutodidactTrainingItem cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (let [rendered-subitems (render-list (:subitems this))]
                                   (if (string/blank? rendered-subitems)
                                     ""
                                     (selmer/render "<div class=\"cvEntry\">
<h3>{{label}}</h3>
{{rendered-subitems|safe}}
</div>
" (assoc this :rendered-subitems rendered-subitems))))))

(extend-type AutodidactTrainingSection cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (let [rendered-items (cv-creator.html-renderer/render-html-all
                                                       [(:relevantReadings this) (:optionalCourses this)])]
                                   (if (string/blank? rendered-items)
                                     ""
                                     (render-section (:label this) rendered-items)))))


(extend-type EducationItem cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (render-entry {:title (:degree this)
                                                :date (:date this)
                                                :place (:school this)
                                                :subitems (:subitems this)})))


(extend-type EducationSubitem cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (selmer/render "<li><strong>{{label}}: </strong>{{value}}</li>" this)))


(extend-type ExperienceItem cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (render-entry {:title (:title this)
                                                :date (:date this)
                                                :place (:business this)
                                                :subitems (:subitems this)})))


(extend-type HeadSection cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (selmer/render "<header class=\"cvHead\">
<h1>{{name}}</h1>
<ul class=\"cvContact\">
{% if eMail %}<li><a href=\"mailto:{{eMail}}\">{{eMail}}</a></li>{% endif %}
{{rendered-phone|safe}}
{% if address %}<li>{{address}}</li>{% endif %}
{{rendered-webpage|safe}}
</ul>
</header>
" (assoc this
         :address (string/join ", " (remove string/blank? [(:addressDoor this) (:addressTown this)]))
         :rendered-phone (cv-creator.html-renderer/render-html-all [(:phone this)])
         :rendered-webpage (cv-creator.html-renderer/render-html-all [(:webPage this)])))))


(extend-type Item cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (if (string/blank? (:value this))
                                   ""
                                   (selmer/render "<li>{{value}}{{rendered-subitems|safe}}</li>
" (assoc this :rendered-subitems (render-list (:subitems this)))))))


(extend-type OptionalCoursesSubitem cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (selmer/render "<li><strong>{{title}}</strong>, {{place}}</li>" this)))


(extend-type PhoneItem cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (if (string/blank? (:value this))
                                   ""
                                   (selmer/render "<li>{{label}}: {{value}}</li>" this))))


(extend-type RelevantReadingsSubitem cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (selmer/render "<li>{{authors}}, <strong>{{title}}</strong></li>" this)))


(extend-type BulletPointSection cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (if (empty? (:items this))
                                   ""
                                   (render-section (:label this) (render-list (:items this))))))


(extend-type Section cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (if (empty? (:items this))
                                   ""
                                   (render-section (:label this)
                                                   (cv-creator.html-renderer/render-html-all (:items this))))))


(extend-type WebPageItem cv-creator.html-renderer/HtmlRenderer
             (render-html [this] (if (string/blank? (:value this))
                                   ""
                                   (selmer/render "<li>{{label}}: <a href=\"{{value}}\">{{value}}</a></li>" this))))


(defn- render-entry [{:keys [subitems] :as entry}]
  (selmer/render "<div class=\"cvEntry\">
<div class=\"cvEntryHeader\">
<h3>{{title}}</h3>
{% if date %}<span class=\"cvDate\">{{date}}</span>{% endif %}
</div>
{% if place %}<p class=\"cvPlace\">{{place}}</p>{% endif %}
{{rendered-subitems|safe}}
</div>
" (assoc entry :rendered-subitems (render-list subitems))))

(defn- render-list [items]
  (let [rendered-items (cv-creator.html-renderer/render-html-all items)]
    (if (string/blank? rendered-items)
      ""
      (str "<ul>" rendered-items "</ul>"))))

(defn- render-section [label rendered-content]
  (selmer/render "<section class=\"cvSection\">
<h2>{{label}}</h2>
{{rendered-content|safe}}
</section>
" {:label label :rendered-content rendered-content}))
